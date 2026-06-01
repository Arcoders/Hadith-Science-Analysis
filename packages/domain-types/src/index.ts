/**
 * @sona/domain-types — shared hadith domain types.
 *
 * Extracted verbatim from the engine's `types.ts` so that both the web client
 * and the AdonisJS backend (`apps/api`) consume ONE source of truth for the
 * domain shapes (NarratorRecord, HadithGrade, Illah, …). The engine and the
 * app continue to import these via the `src/engine/types.ts` re-export shim.
 *
 * These types mirror the exact shape of the original JS (c:/SONA/js) —
 * branded/strict types are NOT introduced here to preserve bit-for-bit parity.
 */

export interface GeoPoint {
  lat: number
  lon: number
}

export interface Critique {
  scholar: string
  opinion: string
  grade: number
}

/**
 * Academic traceability — mandatory for every narrator added in F4+.
 * Entries ported literally from the original JS (pre-F4) have no `sources`
 * populated — that gets filled by hand-curation when they are reviewed.
 */
export interface NarratorSource {
  /** Classical reference work. */
  work: 'taqrib' | 'kashif' | 'tahdhib' | 'jarh' | 'mizan' | 'siyar' | 'lisan' | 'other'
  /** Volume number / مجلد. */
  volume?: number
  /** Page within the volume. */
  page?: number
  /** Entry number (e.g., تقريب التهذيب numbers each ترجمة). */
  entry?: number
  /** Free text when the work is not structured (e.g., "ميزان ج 4 ص 12 الترجمة 1234"). */
  note?: string
}

export interface TeachingPeriod {
  city: string
  from: number
  to: number
}

export type NarratorType = 'sahabi' | 'mukhadram' | 'tabii' | 'atba' | 'atba-atba' | 'later'

export interface NarratorRecord {
  name: string
  /** Additional aliases (besides the global ALIASES). Resolved contextually. */
  aliases?: string[]
  layer: number
  birth: number | null
  death: number | null
  city: string | null
  /** Cities visited (للرحلة في طلب الحديث). Improves meetingProbability when the base city differs. */
  rihla?: string[]
  /** Teaching periods per city. Models "كان في الكوفة قبل 90هـ ثم انتقل البصرة". */
  teachingPeriods?: TeachingPeriod[]
  /** Known معاصرون by name — useful for قلب detection in F12. */
  contemporaries?: string[]
  mudallis: boolean
  tadlisLevel: number
  ikhtilat: number | null
  gradeText: string
  gradeValue: number
  critiques: Critique[]
  teachers: string[]
  students: string[]
  /** Academic traceability — mandatory for new entries (F4+). */
  sources?: NarratorSource[]
  /** Derived category (sahabi / tabii / etc.). */
  narratorType?: NarratorType
  __unknown?: boolean
}

export interface ParsedLink {
  student: string
  teacher: string
  verb: string
}

export interface ParsedIsnad {
  namesOrdered: string[]
  links: ParsedLink[]
  isnadText: string
}

export interface HiddenCutResult {
  hidden: boolean
  gap: number
  note?: string
}

export interface IkhtilatResult {
  issue: boolean
  note?: string
}

export interface MeetingResult {
  prob: number
  note: string
  overlap?: number
}

export type MeetStatus = 'ok' | 'warn' | 'bad'
export type IkhtStatus = 'ok' | 'warn'
export type TadlisIssue = 'ok' | 'bad'
export type GeoNote = 'ok' | 'warn' | 'info'

export interface AnalyzedLink {
  student: NarratorRecord
  teacher: NarratorRecord
  verb: string
  meetProb: number
  meetNote: string
  meetStatus: MeetStatus
  overlapYears: number
  hiddenCut: HiddenCutResult
  studentGrade: number
  teacherGrade: number
  vScore: number
  tadlisIssue: TadlisIssue
  ikht: IkhtStatus
  ikhtNote: string
  distKm: number | null
  geoNote: GeoNote
}

export interface Weights {
  w1: number
  w2: number
  w3: number
  w4: number
  w5: number
}

export interface Breakdown {
  meet: number
  rijalScore: number
  isnadIntegrity: number
  mScore: number
  extras: number
  matnNotes: string[]
}

export interface MatnAnalysis {
  score: number
  notes: string[]
}

export type IllahSeverity = 'قادح' | 'مؤثر' | 'محتمل'

export interface Illah {
  type: string
  severity: IllahSeverity
  sev: 1 | 2 | 3
  icon: string
  who: string
  desc: string
  remedy: string
}

export type HadithGrade = 'صحيح' | 'حسن' | 'حسن لغيره' | 'ضعيف' | 'ضعيف جداً' | 'موضوع'

/**
 * Numeric thresholds for `classifyHadith`. Each is the MINIMUM score for the
 * engine to return that classification; below it, falls to the next level.
 * Constraint: `sahih ≥ hasan ≥ hasanLighairih ≥ daif ≥ daifJiddan`.
 */
export interface ClassifyThresholds {
  /** Minimum score for صحيح (also requires `rijalFloor` and `meetFloor`). */
  sahih: number
  /** Minimum score for حسن (also requires `rijalHasanFloor`). */
  hasan: number
  hasanLighairih: number
  daif: number
  daifJiddan: number
  /** rijalScore floor for صحيح. */
  rijalFloor: number
  /** meet floor for صحيح. */
  meetFloor: number
  /** rijalScore floor for حسن. */
  rijalHasanFloor: number
}

/**
 * Full engine calibration profile. The weights sum to 1 (re-normalized in
 * setWeights). The thresholds determine the classification. The
 * `CalibrationProfile` is injected into the Engine via constructor so that
 * tests and solvers can sweep the space without touching singletons.
 */
export interface CalibrationProfile {
  weights: Weights
  thresholds: ClassifyThresholds
}
