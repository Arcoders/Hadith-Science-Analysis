/**
 * Public engine API. The UI must import ONLY from here.
 */
export type {
  GeoPoint,
  Critique,
  NarratorSource,
  TeachingPeriod,
  NarratorType,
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
  normText,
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

// NOTE: the data-bound singletons (ENGINE, ENGINE_ORIGINAL) and the narrator-DB
// re-exports used to live here. They now live in the APP composition root
// (src/engine/index.ts → later apps/web). This package stays PURE and
// data-agnostic so it can also run server-side (apps/api) against a
// Postgres-backed narrator source. Construct an instance via `new Engine(db)`.
