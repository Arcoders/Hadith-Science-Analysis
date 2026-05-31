/**
 * Public engine API. The UI must import ONLY from here.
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
 * Production singleton — uses the combined DB (original + F4+ extras).
 */
export const ENGINE = new Engine(NARRATORS_DB)

/**
 * Frozen singleton — uses only the frozen legacy-JS narrators
 * (NARRATORS_DB_ORIGINAL). This is what the parity test against cases.json
 * consumes; adding narrators to EXTRAS must not break parity against the
 * original JS engine snapshot.
 */
export const ENGINE_ORIGINAL = new Engine(NARRATORS_DB_ORIGINAL)

export { NARRATORS_DB, NARRATORS_DB_ORIGINAL, NARRATORS_DB_EXTRAS }
