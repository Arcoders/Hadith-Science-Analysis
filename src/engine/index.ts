/**
 * API pública del engine. La UI debe importar SOLO desde aquí.
 */
export type {
  GeoPoint,
  Critique,
  NarratorSource,
  NarratorRecord,
  ParsedLink,
  ParsedIsnad,
  HiddenCutResult,
  IkhtilatResult,
  MeetingResult,
  MeetStatus,
  IkhtStatus,
  TadlisIssue,
  GeoNote,
  AnalyzedLink,
  Weights,
  Breakdown,
  MatnAnalysis,
  IllahSeverity,
  Illah,
  HadithGrade,
  ClassifyThresholds,
  CalibrationProfile,
} from './types'

export {
  GEO,
  GRADE_MAP,
  VERB_SCORES,
  TABAQAT,
  WORDS,
  DIACS,
  COLLECTIONS,
  HADITH_API_BASE,
  DEFAULT_WEIGHTS,
  DEFAULT_THRESHOLDS,
  DEFAULT_PROFILE,
  GOLDEN_ISNAD,
  GOLDEN_MATN,
} from './constants'

export { analyzeHadith, recomputeWithWeights } from './analyze'
export type { AnalysisInput, AnalysisResult } from './analyze'

export {
  stripTashkeel,
  normalizeSpaces,
  unifyArabicLetters,
  normName,
  jaroWinkler,
  computeWeightedGrade,
  bestNarratorMatch,
  mkUnknown,
  ALIASES,
} from './matching'

export { haversine, yearOverlap, layerGap } from './scoring/geometry'
export { verbScore, VERB_REGEX } from './scoring/verb'
export {
  meetingProbability,
  hiddenCutCheck,
  ikhtilatCheck,
  checkNearCities,
} from './scoring/meeting'
export { Engine } from './scoring/Engine'

export { parseIsnad } from './parser/parseIsnad'
export { analyzeMatn } from './parser/matn'
export { splitIsnadMatn, MATN_MARKERS } from './parser/splitIsnadMatn'
export type { SplitResult } from './parser/splitIsnadMatn'

export {
  detectQalb,
  detectTashif,
  detectIdraj,
  detectMukhalafa,
  detectAdvancedIllal,
  rasmSkeleton,
} from './illal'

export {
  choice,
  chance,
  randInt,
  randomNarratorFromDB,
  buildChain,
  randomMatn,
  addNoise,
  type GeneratorParams,
} from './generators'

export { analyzeMultiChain, matnJaccard } from './multichain'
export type { MultiChainResult, CorroborationLink, CorroborationKind } from './multichain'

export { analyzeVariants } from './variants'
export type { VariantResult, VariantCluster } from './variants'

import { Engine } from './scoring/Engine'
import { NARRATORS_DB, NARRATORS_DB_ORIGINAL, NARRATORS_DB_EXTRAS } from '../data/narrators'

/**
 * Singleton de producción — usa la DB combinada (original + extras de F4+).
 */
export const ENGINE = new Engine(NARRATORS_DB)

/**
 * Singleton "frozen" — usa solo los 140 narradores del JS legacy. Es lo que
 * el parity test contra cases.json consume; añadir narradores a EXTRAS no
 * debe romper la parity contra el snapshot del motor JS original.
 */
export const ENGINE_ORIGINAL = new Engine(NARRATORS_DB_ORIGINAL)

export { NARRATORS_DB, NARRATORS_DB_ORIGINAL, NARRATORS_DB_EXTRAS }
