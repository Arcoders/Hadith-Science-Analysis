/**
 * Objective function — evaluates a `CalibrationProfile` against the golden dataset.
 *
 * Primary metric: weighted F1 across HadithGrade classes, weighted by
 * support (number of cases per expected category).
 *
 * Hard constraint (from plan F5): NO case with `expectedGrade = موضوع`
 * may be classified as ≥ حسن لغيره. Each violation incurs a -100 penalty.
 *
 * The solver maximizes `score = weightedF1*100 - penalty*100`. Effective range:
 *   - without violations: [0, 100]
 *   - with violations: can be negative
 *
 * ── PERFORMANCE ────────────────────────────────────────────────────────────
 * Key observation: `analyzeLink` and `breakdown` are INDEPENDENT of the
 * profile. Only `overall` (weights) and `classifyHadith` (thresholds) depend on it.
 * That's why `precomputeCases` runs the expensive matcher once; then each
 * profile evaluation in the solver is O(cases) with trivial computations.
 */
import type {
  AnalyzedLink,
  Breakdown,
  CalibrationProfile,
  HadithGrade,
  NarratorRecord,
} from '../../src/engine/index.ts'
import { Engine, parseIsnad } from '../../src/engine/index.ts'
import type { GoldenCase } from '../../src/data/golden/index.ts'

const GRADES_ORDER: readonly HadithGrade[] = [
  'صحيح',
  'حسن',
  'حسن لغيره',
  'ضعيف',
  'ضعيف جداً',
  'موضوع',
]

const FORBIDDEN_FOR_MAWDU = new Set<HadithGrade>(['صحيح', 'حسن', 'حسن لغيره'])

export interface CaseEvaluation {
  expected: HadithGrade
  actual: HadithGrade
  score: number
  isViolation: boolean
  id: string
}

export interface ObjectiveMetrics {
  weightedF1: number
  accuracy: number
  perClassF1: Record<HadithGrade, number>
  perClassSupport: Record<HadithGrade, number>
  violations: number
  evaluations: CaseEvaluation[]
}

export interface ObjectiveResult {
  /** Score the solver MAXIMIZES. */
  score: number
  metrics: ObjectiveMetrics
}

/** Precomputed result per case: everything that does not depend on the profile. */
export interface PrecomputedCase {
  id: string
  expected: HadithGrade
  links: readonly AnalyzedLink[]
  breakdown: Breakdown
  matn: string
}

/**
 * Precomputes `links` and `breakdown` for each case (independent of the profile).
 * This avoids redoing bestNarratorMatch on every solver iteration.
 */
export function precomputeCases(
  cases: readonly GoldenCase[],
  db: readonly NarratorRecord[],
): PrecomputedCase[] {
  const engine = new Engine(db)
  const out: PrecomputedCase[] = []
  for (const c of cases) {
    const parsed = parseIsnad(c.isnad)
    const links = parsed.links.map((l) => engine.analyzeLink(l))
    const breakdown = engine.breakdown(links, c.matn)
    out.push({ id: c.id, expected: c.expectedGrade, links, breakdown, matn: c.matn })
  }
  return out
}

/** Applies a profile to precomputed cases — O(cases), cheap. */
function evaluatePrecomputed(
  cases: readonly PrecomputedCase[],
  profile: CalibrationProfile,
): CaseEvaluation[] {
  const { w1, w2, w3, w4, w5 } = profile.weights
  const t = profile.thresholds
  const evals: CaseEvaluation[] = []
  for (const c of cases) {
    const b = c.breakdown
    const raw =
      w1 * b.meet + w2 * b.rijalScore + w3 * b.isnadIntegrity + w4 * b.mScore + w5 * b.extras
    const score = Math.round(100 * Math.min(1, Math.max(0, raw)))
    let actual: HadithGrade
    if (score >= t.sahih && b.rijalScore >= t.rijalFloor && b.meet >= t.meetFloor) actual = 'صحيح'
    else if (score >= t.hasan && b.rijalScore >= t.rijalHasanFloor) actual = 'حسن'
    else if (score >= t.hasanLighairih) actual = 'حسن لغيره'
    else if (score >= t.daif) actual = 'ضعيف'
    else if (score >= t.daifJiddan) actual = 'ضعيف جداً'
    else actual = 'موضوع'
    const isViolation = c.expected === 'موضوع' && FORBIDDEN_FOR_MAWDU.has(actual)
    evals.push({ id: c.id, expected: c.expected, actual, score, isViolation })
  }
  return evals
}

/** Per-class F1 + weighted F1 over the support distribution. */
function computeF1Metrics(evaluations: readonly CaseEvaluation[]): {
  weightedF1: number
  accuracy: number
  perClassF1: Record<HadithGrade, number>
  perClassSupport: Record<HadithGrade, number>
} {
  const tp = new Map<HadithGrade, number>()
  const fp = new Map<HadithGrade, number>()
  const fn = new Map<HadithGrade, number>()
  const support = new Map<HadithGrade, number>()
  for (const g of GRADES_ORDER) {
    tp.set(g, 0)
    fp.set(g, 0)
    fn.set(g, 0)
    support.set(g, 0)
  }

  let correct = 0
  for (const ev of evaluations) {
    support.set(ev.expected, support.get(ev.expected)! + 1)
    if (ev.expected === ev.actual) {
      tp.set(ev.expected, tp.get(ev.expected)! + 1)
      correct++
    } else {
      fn.set(ev.expected, fn.get(ev.expected)! + 1)
      fp.set(ev.actual, fp.get(ev.actual)! + 1)
    }
  }

  const perClassF1: Record<HadithGrade, number> = {} as Record<HadithGrade, number>
  const perClassSupport: Record<HadithGrade, number> = {} as Record<HadithGrade, number>
  let totalSupport = 0
  let weightedF1 = 0
  for (const g of GRADES_ORDER) {
    const t = tp.get(g)!,
      f = fp.get(g)!,
      n = fn.get(g)!
    const precision = t + f > 0 ? t / (t + f) : 0
    const recall = t + n > 0 ? t / (t + n) : 0
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0
    const sup = support.get(g)!
    perClassF1[g] = f1
    perClassSupport[g] = sup
    weightedF1 += f1 * sup
    totalSupport += sup
  }
  weightedF1 = totalSupport > 0 ? weightedF1 / totalSupport : 0

  return {
    weightedF1,
    accuracy: evaluations.length > 0 ? correct / evaluations.length : 0,
    perClassF1,
    perClassSupport,
  }
}

/** Evaluates a profile over precomputed cases. */
export function evaluateProfile(
  cases: readonly PrecomputedCase[],
  profile: CalibrationProfile,
): ObjectiveResult {
  const evaluations = evaluatePrecomputed(cases, profile)
  const violations = evaluations.filter((e) => e.isViolation).length
  const f1m = computeF1Metrics(evaluations)
  const score = f1m.weightedF1 * 100 - violations * 100
  return {
    score,
    metrics: {
      ...f1m,
      violations,
      evaluations,
    },
  }
}
