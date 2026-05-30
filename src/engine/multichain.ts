/**
 * analyzeMultiChain (F13) — المتابعات والشواهد.
 *
 * Principio clásico: حديث ضعيف لضعف حفظ راويه (لا لكذبٍ أو وضعٍ) يرتقي إلى
 * «حسن لغيره» إذا تابعه أو شهد له طريقٌ آخر مستقل. الضعيف جداً والموضوع لا
 * يرتقيان (لا يُجبر الوضع بالتعدد).
 *
 *   - متابعة: طريق آخر بنفس المعنى تقريباً (jaccard متن عالٍ) يدعم نفس الرواية.
 *   - شاهد:   حديث بمعنى قريب من طريق مختلف (jaccard متوسط).
 *
 * El corroborationBonus ∈ [0, 0.15]. Elevación a حسن لغيره si bonus ≥ 0.05 y
 * la base es exactamente «ضعيف».
 */
import type { Engine } from './scoring/Engine'
import { analyzeHadith, type AnalysisInput, type AnalysisResult } from './analyze'
import { stripTashkeel, unifyArabicLetters, normName } from './matching/normalize'
import type { HadithGrade } from './types'

const MUTABAA_JACCARD = 0.7 // متن casi idéntico → متابعة
const SHAHID_JACCARD = 0.4 // معنى قريب → شاهد
const MUTABAA_BONUS = 0.08
const SHAHID_BONUS = 0.05
const MAX_BONUS = 0.15
const ELEVATE_THRESHOLD = 0.05

export type CorroborationKind = 'متابعة' | 'شاهد' | 'غير متعلق'

export interface CorroborationLink {
  index: number
  kind: CorroborationKind
  matnJaccard: number
  /** Independencia respecto al primario (1 = cadena totalmente distinta). */
  independence: number
  counts: boolean
}

export interface MultiChainResult {
  chains: AnalysisResult[]
  primaryIndex: number
  baseGrade: HadithGrade
  finalGrade: HadithGrade
  corroborationBonus: number
  corroborators: CorroborationLink[]
  elevated: boolean
  notes: string[]
}

/** Tokeniza un متن a un set normalizado (sin tashkeel, unificado). */
function matnTokens(matn: string): Set<string> {
  const norm = unifyArabicLetters(stripTashkeel(matn))
    .replace(/[^؀-ۿ\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return new Set(norm.split(' ').filter((w) => w.length > 1))
}

export function matnJaccard(a: string, b: string): number {
  const A = matnTokens(a)
  const B = matnTokens(b)
  if (!A.size || !B.size) return 0
  let inter = 0
  for (const t of A) if (B.has(t)) inter++
  const union = A.size + B.size - inter
  return union > 0 ? inter / union : 0
}

/** Set de narradores (normName) de una cadena analizada. */
function narratorSet(r: AnalysisResult): Set<string> {
  const names = new Set<string>()
  if (r.links.length) {
    names.add(normName(r.links[0]!.student.name))
    for (const l of r.links) names.add(normName(l.teacher.name))
  }
  return names
}

/** 1 − jaccard(narradores) → 1 significa cadenas totalmente independientes. */
function independenceOf(a: AnalysisResult, b: AnalysisResult): number {
  const A = narratorSet(a)
  const B = narratorSet(b)
  if (!A.size || !B.size) return 1
  let inter = 0
  for (const t of A) if (B.has(t)) inter++
  const union = A.size + B.size - inter
  const overlap = union > 0 ? inter / union : 0
  return 1 - overlap
}

/** الضعيف جداً والموضوع لا يقبلان التقوية. */
function canBeStrengthened(grade: HadithGrade): boolean {
  return grade === 'ضعيف'
}

export function analyzeMultiChain(
  engine: Engine,
  inputs: readonly AnalysisInput[],
): MultiChainResult {
  const chains = inputs.filter((c) => c.isnad.trim()).map((c) => analyzeHadith(engine, c))

  if (!chains.length) {
    return {
      chains: [],
      primaryIndex: -1,
      baseGrade: 'موضوع',
      finalGrade: 'موضوع',
      corroborationBonus: 0,
      corroborators: [],
      elevated: false,
      notes: ['لا توجد أسانيد صالحة للتحليل.'],
    }
  }

  // Primario = mayor score (la طريق más fuerte por sí misma).
  let primaryIndex = 0
  for (let i = 1; i < chains.length; i++) {
    if (chains[i]!.score > chains[primaryIndex]!.score) primaryIndex = i
  }
  const primary = chains[primaryIndex]!
  const baseGrade = primary.classify

  const corroborators: CorroborationLink[] = []
  let bonus = 0
  for (let i = 0; i < chains.length; i++) {
    if (i === primaryIndex) continue
    const other = chains[i]!
    const j = matnJaccard(primary.matn, other.matn)
    const independence = independenceOf(primary, other)
    let kind: CorroborationKind = 'غير متعلق'
    if (j >= MUTABAA_JACCARD) kind = 'متابعة'
    else if (j >= SHAHID_JACCARD) kind = 'شاهد'
    // Cuenta solo si es متابعة/شاهد Y es independiente (راوٍ مختلف en la طريق).
    const counts = kind !== 'غير متعلق' && independence > 0
    if (counts) {
      bonus += kind === 'متابعة' ? MUTABAA_BONUS : SHAHID_BONUS
    }
    corroborators.push({ index: i, kind, matnJaccard: j, independence, counts })
  }
  bonus = Math.min(MAX_BONUS, bonus)

  const countsTotal = corroborators.filter((c) => c.counts).length
  let finalGrade = baseGrade
  let elevated = false
  const notes: string[] = []

  if (countsTotal === 0) {
    notes.push('لم يُعثر على متابع أو شاهد مستقل يقوّي الرواية.')
  } else if (bonus >= ELEVATE_THRESHOLD && canBeStrengthened(baseGrade)) {
    finalGrade = 'حسن لغيره'
    elevated = true
    notes.push(
      `ارتقى الحديث من «ضعيف» إلى «حسن لغيره» بتقوية ${countsTotal} ${countsTotal === 1 ? 'طريق' : 'طرق'} مستقلة (تقوية ${Math.round(bonus * 100)}%).`,
    )
  } else if (!canBeStrengthened(baseGrade)) {
    notes.push(
      baseGrade === 'موضوع' || baseGrade === 'ضعيف جداً'
        ? 'الرواية شديدة الضعف أو موضوعة — لا تُجبر بالمتابعات.'
        : `الرواية «${baseGrade}» أصلاً، والمتابعات تزيدها قوة دون تغيير الرتبة.`,
    )
  }

  return {
    chains,
    primaryIndex,
    baseGrade,
    finalGrade,
    corroborationBonus: bonus,
    corroborators,
    elevated,
    notes,
  }
}
