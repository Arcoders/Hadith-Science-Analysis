/**
 * Orquestador de F5. Pipeline:
 *
 *   1. Carga golden dataset (22 cases)
 *   2. Split determinístico (seed fija): 5 hold-out + 17 training
 *   3. Precomputa (links, breakdown) para todos los cases (caro, una vez)
 *   4. Anneal sobre el training set precomputado → mejor profile
 *   5. Evalúa mejor profile sobre hold-out (UNBIASED metric)
 *   6. Persiste profile a `src/engine/constants.calibrated.ts`
 *   7. Emite reporte a `data/intermediate/calibrate-report.json`
 *   8. Imprime resumen + delta vs DEFAULT_PROFILE
 *
 * Uso:
 *   npm run calibrate
 *
 * No es destructivo de DEFAULT_PROFILE (default sigue siendo el JS legacy).
 * El calibrated profile vive en archivo separado y se importa explícitamente
 * (e.g. tests / UI / producción cuando se decida adoptarlo).
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import type {
  CalibrationProfile,
  HadithGrade,
} from '../../src/engine/index.ts'
import { DEFAULT_PROFILE, NARRATORS_DB } from '../../src/engine/index.ts'
import { GOLDEN_DATASET, type GoldenCase } from '../../src/data/golden/index.ts'
import { evaluateProfile, precomputeCases } from './objective.mts'
import { anneal, DEFAULT_CONFIG } from './anneal.mts'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '../..')
const OUT_TS = resolve(ROOT, 'src/engine/constants.calibrated.ts')
const OUT_REPORT = resolve(ROOT, 'data/intermediate/calibrate-report.json')

// ─── Split determinístico: hold-out por seed mulberry32 ──────────────────
function splitTrainHoldout(
  cases: readonly GoldenCase[],
  holdoutSize: number,
  seed: number,
): { train: GoldenCase[]; holdout: GoldenCase[] } {
  let s = seed >>> 0
  const rand = () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const shuffled = [...cases]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!]
  }
  return {
    holdout: shuffled.slice(0, holdoutSize),
    train: shuffled.slice(holdoutSize),
  }
}

// ─── Run ─────────────────────────────────────────────────────────────────
const HOLDOUT_SIZE = 5
const SPLIT_SEED = 1234
const { train, holdout } = splitTrainHoldout(GOLDEN_DATASET, HOLDOUT_SIZE, SPLIT_SEED)

console.log('=== F5 Calibration ===')
console.log(`Dataset: ${GOLDEN_DATASET.length} cases`)
console.log(`Train:   ${train.length} cases`)
console.log(`Holdout: ${holdout.length} cases (${holdout.map((c) => c.id).join(', ')})`)
console.log(`DB: ${NARRATORS_DB.length} narrators`)
console.log('')

// Precompute (links, breakdown) — caro, una vez.
console.log('Precomputing links/breakdown for all cases...')
const tPre = Date.now()
const trainPC = precomputeCases(train, NARRATORS_DB)
const holdoutPC = precomputeCases(holdout, NARRATORS_DB)
const combinedPC = precomputeCases(GOLDEN_DATASET, NARRATORS_DB)
console.log(`  done in ${((Date.now() - tPre) / 1000).toFixed(1)}s`)
console.log('')

// Evaluación inicial con DEFAULT_PROFILE
const initialTrain = evaluateProfile(trainPC, DEFAULT_PROFILE)
const initialHoldout = evaluateProfile(holdoutPC, DEFAULT_PROFILE)
console.log('Default profile:')
console.log(`  train  → weightedF1=${initialTrain.metrics.weightedF1.toFixed(3)}  acc=${initialTrain.metrics.accuracy.toFixed(3)}  violations=${initialTrain.metrics.violations}  score=${initialTrain.score.toFixed(1)}`)
console.log(`  holdout→ weightedF1=${initialHoldout.metrics.weightedF1.toFixed(3)}  acc=${initialHoldout.metrics.accuracy.toFixed(3)}  violations=${initialHoldout.metrics.violations}  score=${initialHoldout.score.toFixed(1)}`)
console.log('')

// Anneal sobre el training set precomputado
console.log(`Annealing (${DEFAULT_CONFIG.iterations} iters, seed=${DEFAULT_CONFIG.seed})...`)
const t0 = Date.now()
const result = anneal(
  DEFAULT_PROFILE,
  (p) => evaluateProfile(trainPC, p),
)
const elapsed = ((Date.now() - t0) / 1000).toFixed(1)
console.log(`Done in ${elapsed}s · ${result.acceptances} acceptances / ${result.iterations} iters`)
console.log(`  initial score: ${result.initialScore.toFixed(1)}`)
console.log(`  best score:    ${result.bestScore.toFixed(1)}  (Δ ${(result.bestScore - result.initialScore).toFixed(1)})`)
console.log('')

// Evaluar best profile en hold-out
const bestTrain = evaluateProfile(trainPC, result.best)
const bestHoldout = evaluateProfile(holdoutPC, result.best)
console.log('Best profile (post-anneal):')
console.log(`  train  → weightedF1=${bestTrain.metrics.weightedF1.toFixed(3)}  acc=${bestTrain.metrics.accuracy.toFixed(3)}  violations=${bestTrain.metrics.violations}  score=${bestTrain.score.toFixed(1)}`)
console.log(`  holdout→ weightedF1=${bestHoldout.metrics.weightedF1.toFixed(3)}  acc=${bestHoldout.metrics.accuracy.toFixed(3)}  violations=${bestHoldout.metrics.violations}  score=${bestHoldout.score.toFixed(1)}`)
console.log('')

// Delta vs default
function fmtDelta(before: number, after: number): string {
  const d = after - before
  const sign = d > 0 ? '+' : ''
  return `${sign}${d.toFixed(3)}`
}
console.log('Delta train  weightedF1:', fmtDelta(initialTrain.metrics.weightedF1, bestTrain.metrics.weightedF1))
console.log('Delta holdout weightedF1:', fmtDelta(initialHoldout.metrics.weightedF1, bestHoldout.metrics.weightedF1))
const overfitGap = bestTrain.metrics.weightedF1 - bestHoldout.metrics.weightedF1
console.log(`Overfit gap (train - holdout): ${overfitGap.toFixed(3)}`)
console.log('')

// Persist best profile
function fmtProfile(p: CalibrationProfile): string {
  return `// Auto-generated by scripts/calibrate/run.mts on ${new Date().toISOString().slice(0, 10)}.
// Calibrated against ${train.length} training cases + ${holdout.length} hold-out cases
// from src/data/golden/hadiths.json. DB: ${NARRATORS_DB.length} narrators.
//
// To use:  import { CALIBRATED_PROFILE } from '@/engine/constants.calibrated'
//          const engine = new Engine(NARRATORS_DB, CALIBRATED_PROFILE)
//
// DEFAULT_PROFILE in constants.ts continúa siendo el JS legacy (preservado para
// parity tests). Re-run \`npm run calibrate\` para regenerar.
import type { CalibrationProfile } from './types'

export const CALIBRATED_PROFILE: CalibrationProfile = {
  weights: {
    w1: ${p.weights.w1.toFixed(6)},
    w2: ${p.weights.w2.toFixed(6)},
    w3: ${p.weights.w3.toFixed(6)},
    w4: ${p.weights.w4.toFixed(6)},
    w5: ${p.weights.w5.toFixed(6)},
  },
  thresholds: {
    sahih: ${p.thresholds.sahih.toFixed(2)},
    hasan: ${p.thresholds.hasan.toFixed(2)},
    hasanLighairih: ${p.thresholds.hasanLighairih.toFixed(2)},
    daif: ${p.thresholds.daif.toFixed(2)},
    daifJiddan: ${p.thresholds.daifJiddan.toFixed(2)},
    rijalFloor: ${p.thresholds.rijalFloor.toFixed(3)},
    meetFloor: ${p.thresholds.meetFloor.toFixed(3)},
    rijalHasanFloor: ${p.thresholds.rijalHasanFloor.toFixed(3)},
  },
}
`
}
writeFileSync(OUT_TS, fmtProfile(result.best), 'utf-8')
console.log(`✓ Persisted calibrated profile to ${OUT_TS}`)

// Persist report
function stripEvals<T extends { evaluations: unknown }>(m: T): Omit<T, 'evaluations'> {
  const { evaluations: _e, ...rest } = m
  return rest
}

mkdirSync(dirname(OUT_REPORT), { recursive: true })
const report = {
  generated_at: new Date().toISOString(),
  dataset_size: GOLDEN_DATASET.length,
  train_size: train.length,
  holdout_size: holdout.length,
  holdout_ids: holdout.map((c) => c.id),
  split_seed: SPLIT_SEED,
  db_size: NARRATORS_DB.length,
  config: DEFAULT_CONFIG,
  initial: {
    train: { metrics: stripEvals(initialTrain.metrics) },
    holdout: { metrics: stripEvals(initialHoldout.metrics) },
  },
  best: {
    profile: result.best,
    score: result.bestScore,
    acceptances: result.acceptances,
    train: { metrics: stripEvals(bestTrain.metrics), perCaseEvaluations: bestTrain.metrics.evaluations },
    holdout: { metrics: stripEvals(bestHoldout.metrics), perCaseEvaluations: bestHoldout.metrics.evaluations },
  },
  delta: {
    train_weightedF1: bestTrain.metrics.weightedF1 - initialTrain.metrics.weightedF1,
    holdout_weightedF1: bestHoldout.metrics.weightedF1 - initialHoldout.metrics.weightedF1,
    overfit_gap: overfitGap,
  },
  history: result.history,
}

writeFileSync(OUT_REPORT, JSON.stringify(report, null, 2) + '\n', 'utf-8')
console.log(`✓ Report: ${OUT_REPORT}`)

// Per-class summary (best on combined)
const combined = evaluateProfile(combinedPC, result.best)
console.log('\nBest profile on ALL 22 cases (train+holdout):')
console.log(`  weightedF1=${combined.metrics.weightedF1.toFixed(3)}  acc=${combined.metrics.accuracy.toFixed(3)}  violations=${combined.metrics.violations}`)
const grades: HadithGrade[] = ['صحيح', 'حسن', 'حسن لغيره', 'ضعيف', 'ضعيف جداً', 'موضوع']
console.log('  per-class F1:')
for (const g of grades) {
  const f1 = combined.metrics.perClassF1[g]
  const sup = combined.metrics.perClassSupport[g]
  if (sup > 0) console.log(`    ${g.padEnd(12)} F1=${f1.toFixed(3)}  support=${sup}`)
}
