/**
 * Full analysis orchestration — the typed equivalent of `analyzeOne` from
 * c:/SONA/js/app.js:79. Composes the pure Engine pieces into a single
 * immutable `AnalysisResult`.
 *
 * NOT added as an Engine method, to keep the class focused on the atomic
 * operations (which the parity test exercises individually). This helper is
 * the surface the UI consumes.
 */
import type { Engine } from './scoring/Engine'
import { parseIsnad } from './parser/parseIsnad'
import type { AnalyzedLink, Breakdown, HadithGrade, Illah, ParsedIsnad } from './types'

export interface AnalysisInput {
  isnad: string
  matn: string
}

export interface AnalysisResult {
  isnad: string
  matn: string
  parsed: ParsedIsnad
  links: AnalyzedLink[]
  score: number
  breakdown: Breakdown
  classify: HadithGrade
  illal: Illah[]
}

/**
 * Runs the full pipeline: parseIsnad → analyzeLink×N → overall → breakdown →
 * classifyHadith → detectIllal. The `score`/`breakdown`/`classify` depend on
 * the engine's current weights/thresholds; the `links` do not.
 */
export function analyzeHadith(engine: Engine, { isnad, matn }: AnalysisInput): AnalysisResult {
  const parsed = parseIsnad(isnad)
  const links = parsed.links.map((l) => engine.analyzeLink(l))
  const breakdown = engine.breakdown(links, matn)
  const score = engine.overall(links, matn)
  const classify = engine.classifyHadith(score, breakdown)
  const illal = engine.detectIllalExtended(links, matn)
  return { isnad, matn, parsed, links, score, breakdown, classify, illal }
}

/**
 * Recomputes only what depends on the weights/thresholds, reusing the
 * already-computed `links` (the expensive matcher is not re-run). For the case
 * of moving the weight sliders with an active analysis.
 */
export function recomputeWithWeights(engine: Engine, prev: AnalysisResult): AnalysisResult {
  const breakdown = engine.breakdown(prev.links, prev.matn)
  const score = engine.overall(prev.links, prev.matn)
  const classify = engine.classifyHadith(score, breakdown)
  return { ...prev, breakdown, score, classify }
}
