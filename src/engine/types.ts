/**
 * Dominio del motor de análisis. Estos tipos reflejan el shape exacto del JS
 * actual (c:/SONA/js) — no se introduce branded/strict types en F2 para
 * preservar parity bit-a-bit. F2.5+ refinará tipos sin cambiar comportamiento.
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
 * Trazabilidad académica obligatoria para cada نَرَّاتor añadido en F4+.
 * Las entradas portadas literalmente del JS original (anteriores a F4) no
 * tienen `sources` poblado — eso se llena por hand-curation cuando se revisan.
 */
export interface NarratorSource {
  /** Obra clásica de referencia. */
  work: 'taqrib' | 'kashif' | 'tahdhib' | 'jarh' | 'mizan' | 'siyar' | 'lisan' | 'other'
  /** Número de volumen / مجلد. */
  volume?: number
  /** Página dentro del volumen. */
  page?: number
  /** Número de entrada (e.g., تقريب التهذيب numera cada ترجمة). */
  entry?: number
  /** Texto libre si la obra no es estructurada (ej. "ميزان ج 4 ص 12 الترجمة 1234"). */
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
  /** Alias adicionales (además de los del ALIASES global). Resuelven contextualmente. */
  aliases?: string[]
  layer: number
  birth: number | null
  death: number | null
  city: string | null
  /** Ciudades visitadas (للرحلة في طلب الحديث). Mejora meetingProbability cuando ciudad base difiere. */
  rihla?: string[]
  /** Períodos de enseñanza por ciudad. Modela "كان في الكوفة قبل 90هـ ثم انتقل البصرة". */
  teachingPeriods?: TeachingPeriod[]
  /** معاصرون conocidos por nombre — útil para detección de قلب en F12. */
  contemporaries?: string[]
  mudallis: boolean
  tadlisLevel: number
  ikhtilat: number | null
  gradeText: string
  gradeValue: number
  critiques: Critique[]
  teachers: string[]
  students: string[]
  /** Trazabilidad académica — obligatoria para entradas nuevas (F4+). */
  sources?: NarratorSource[]
  /** Categoría derivada (sahabi / tabii / etc.). */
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
 * Umbrales numéricos para `classifyHadith`. Cada uno es el score MÍNIMO para
 * que el motor devuelva esa clasificación; por debajo cae al siguiente nivel.
 * Constraint: `sahih ≥ hasan ≥ hasanLighairih ≥ daif ≥ daifJiddan`.
 */
export interface ClassifyThresholds {
  /** Score mínimo para صحيح (además requiere `rijalFloor` y `meetFloor`). */
  sahih: number
  /** Score mínimo para حسن (además requiere `rijalHasanFloor`). */
  hasan: number
  hasanLighairih: number
  daif: number
  daifJiddan: number
  /** Floor de rijalScore para صحيح. */
  rijalFloor: number
  /** Floor de meet para صحيح. */
  meetFloor: number
  /** Floor de rijalScore para حسن. */
  rijalHasanFloor: number
}

/**
 * Perfil completo de calibración del engine. Los pesos suman 1 (se
 * re-normalizan en setWeights). Los thresholds determinan la clasificación.
 * El `CalibrationProfile` se inyecta al Engine via constructor para que tests
 * y solvers puedan barrer el espacio sin tocar singletons.
 */
export interface CalibrationProfile {
  weights: Weights
  thresholds: ClassifyThresholds
}
