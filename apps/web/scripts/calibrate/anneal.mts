/**
 * Simulated annealing solver for CalibrationProfile.
 *
 * - 10 free parameters (5 thresholds + 5 weights)
 * - Hard constraints: thresholds strictly decreasing; weights renormalize to 1
 * - Seedable PRNG for reproducibility
 */
import type { CalibrationProfile, Weights, ClassifyThresholds } from '../../src/engine/index.ts'
import { DEFAULT_PROFILE } from '../../src/engine/index.ts'
import type { ObjectiveResult } from './objective.mts'

export interface AnnealConfig {
  /** Total iterations. */
  iterations: number
  /** Initial temperature. */
  t0: number
  /** Cooling factor per iteration (T *= cool). */
  cool: number
  /** PRNG seed. */
  seed: number
  /** Stdev (relative to the range) of the gaussian perturbation. */
  stepSize: number
}

export const DEFAULT_CONFIG: AnnealConfig = {
  iterations: 800,
  t0: 25,
  cool: 0.995,
  seed: 42,
  stepSize: 0.15,
}

// ─── Seedable PRNG (mulberry32, same as parity-snapshot) ─────────────────
function mulberry32(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function gaussian(rng: () => number): number {
  // Box-Muller
  const u1 = Math.max(rng(), 1e-9)
  const u2 = rng()
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
}

// ─── Valid ranges for each parameter ─────────────────────────────────────
interface ParamRange {
  lo: number
  hi: number
}
const THRESHOLD_RANGES: Record<
  keyof Pick<ClassifyThresholds, 'sahih' | 'hasan' | 'hasanLighairih' | 'daif' | 'daifJiddan'>,
  ParamRange
> = {
  sahih: { lo: 70, hi: 95 },
  hasan: { lo: 55, hi: 80 },
  hasanLighairih: { lo: 40, hi: 70 },
  daif: { lo: 25, hi: 55 },
  daifJiddan: { lo: 10, hi: 35 },
}
const WEIGHT_RANGE: ParamRange = { lo: 0.05, hi: 0.5 }

function clamp(v: number, range: ParamRange): number {
  return Math.max(range.lo, Math.min(range.hi, v))
}

/** Normalizes weights to sum=1 and clamps them to the individual range. */
function normalizeWeights(w: Weights): Weights {
  const clamped: Weights = {
    w1: clamp(w.w1, WEIGHT_RANGE),
    w2: clamp(w.w2, WEIGHT_RANGE),
    w3: clamp(w.w3, WEIGHT_RANGE),
    w4: clamp(w.w4, WEIGHT_RANGE),
    w5: clamp(w.w5, WEIGHT_RANGE),
  }
  const s = clamped.w1 + clamped.w2 + clamped.w3 + clamped.w4 + clamped.w5
  if (s === 0) return DEFAULT_PROFILE.weights
  return {
    w1: clamped.w1 / s,
    w2: clamped.w2 / s,
    w3: clamped.w3 / s,
    w4: clamped.w4 / s,
    w5: clamped.w5 / s,
  }
}

/** Enforce thresholds strictly decreasing: sahih > hasan > ... > daifJiddan. */
function enforceThresholdsOrder(t: ClassifyThresholds): ClassifyThresholds {
  const sahih = clamp(t.sahih, THRESHOLD_RANGES.sahih)
  const hasan = Math.min(clamp(t.hasan, THRESHOLD_RANGES.hasan), sahih - 1)
  const hasanLighairih = Math.min(
    clamp(t.hasanLighairih, THRESHOLD_RANGES.hasanLighairih),
    hasan - 1,
  )
  const daif = Math.min(clamp(t.daif, THRESHOLD_RANGES.daif), hasanLighairih - 1)
  const daifJiddan = Math.min(clamp(t.daifJiddan, THRESHOLD_RANGES.daifJiddan), daif - 1)
  return {
    sahih,
    hasan,
    hasanLighairih,
    daif,
    daifJiddan,
    rijalFloor: t.rijalFloor,
    meetFloor: t.meetFloor,
    rijalHasanFloor: t.rijalHasanFloor,
  }
}

/**
 * Generates a neighbor: perturbs ONE parameter with gaussian(0, stepSize × range).
 */
function neighbor(
  profile: CalibrationProfile,
  rng: () => number,
  stepSize: number,
): CalibrationProfile {
  // 10 dims: 5 thresholds + 5 weights. Each with equal probability.
  const dim = Math.floor(rng() * 10)

  if (dim < 5) {
    const keys = ['sahih', 'hasan', 'hasanLighairih', 'daif', 'daifJiddan'] as const
    const k = keys[dim]!
    const range = THRESHOLD_RANGES[k]
    const step = gaussian(rng) * stepSize * (range.hi - range.lo)
    const newThresholds = { ...profile.thresholds, [k]: profile.thresholds[k] + step }
    return {
      weights: profile.weights,
      thresholds: enforceThresholdsOrder(newThresholds),
    }
  }

  const wKeys = ['w1', 'w2', 'w3', 'w4', 'w5'] as const
  const wk = wKeys[dim - 5]!
  const wStep = gaussian(rng) * stepSize * (WEIGHT_RANGE.hi - WEIGHT_RANGE.lo)
  const newWeights = { ...profile.weights, [wk]: profile.weights[wk] + wStep }
  return {
    weights: normalizeWeights(newWeights),
    thresholds: profile.thresholds,
  }
}

export interface AnnealHistory {
  iteration: number
  current: number
  best: number
  temperature: number
  accepted: boolean
}

export interface AnnealResult {
  best: CalibrationProfile
  bestScore: number
  initialScore: number
  iterations: number
  acceptances: number
  history: AnnealHistory[]
}

export function anneal(
  initial: CalibrationProfile,
  evaluate: (p: CalibrationProfile) => ObjectiveResult,
  config: Partial<AnnealConfig> = {},
): AnnealResult {
  const cfg: AnnealConfig = { ...DEFAULT_CONFIG, ...config }
  const rng = mulberry32(cfg.seed)

  let current = {
    ...initial,
    thresholds: enforceThresholdsOrder(initial.thresholds),
    weights: normalizeWeights(initial.weights),
  }
  let currentScore = evaluate(current).score
  let best = current
  let bestScore = currentScore
  const initialScore = currentScore

  let temperature = cfg.t0
  let acceptances = 0
  const history: AnnealHistory[] = []
  const historyEvery = Math.max(1, Math.floor(cfg.iterations / 80))

  for (let i = 0; i < cfg.iterations; i++) {
    const candidate = neighbor(current, rng, cfg.stepSize)
    const candidateScore = evaluate(candidate).score
    const delta = candidateScore - currentScore
    let accepted = false
    if (delta > 0) {
      accepted = true
    } else if (temperature > 0 && rng() < Math.exp(delta / temperature)) {
      accepted = true
    }
    if (accepted) {
      current = candidate
      currentScore = candidateScore
      acceptances++
      if (currentScore > bestScore) {
        best = current
        bestScore = currentScore
      }
    }
    temperature *= cfg.cool
    if (i % historyEvery === 0 || i === cfg.iterations - 1) {
      history.push({ iteration: i, current: currentScore, best: bestScore, temperature, accepted })
    }
  }

  return { best, bestScore, initialScore, iterations: cfg.iterations, acceptances, history }
}
