/**
 * Orquestación de análisis completo — el equivalente tipado de `analyzeOne`
 * de c:/SONA/js/app.js:79. Compone las piezas puras del Engine en un único
 * `AnalysisResult` inmutable.
 *
 * NO se añade como método de Engine para mantener la clase enfocada en las
 * operaciones atómicas (que el parity test ejercita individualmente). Este
 * helper es la superficie que la UI consume.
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
 * Ejecuta el pipeline completo: parseIsnad → analyzeLink×N → overall →
 * breakdown → classifyHadith → detectIllal. El `score`/`breakdown`/`classify`
 * dependen de los weights/thresholds actuales del engine; los `links` no.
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
 * Recalcula solo lo que depende de los weights/thresholds, reutilizando los
 * `links` ya computados (el matcher caro no se re-ejecuta). Para el caso de
 * mover sliders de pesos con un análisis activo.
 */
export function recomputeWithWeights(engine: Engine, prev: AnalysisResult): AnalysisResult {
  const breakdown = engine.breakdown(prev.links, prev.matn)
  const score = engine.overall(prev.links, prev.matn)
  const classify = engine.classifyHadith(score, breakdown)
  return { ...prev, breakdown, score, classify }
}
