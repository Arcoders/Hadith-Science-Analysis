/**
 * computeWeightedGrade — literal port of narrators.js:1170-1193.
 * The per-scholar weights reflect classical precedence.
 */
import type { Critique } from '../types'

const SCHOLAR_WEIGHT: Readonly<Record<string, number>> = {
  أحمد: 1.3,
  'ابن معين': 1.3,
  'يحيى القطان': 1.2,
  البخاري: 1.3,
  مسلم: 1.2,
  'ابن المديني': 1.2,
  'أبو زرعة': 1.1,
  'أبو حاتم': 1.1,
  الذهبي: 1.0,
  'ابن حجر': 1.0,
  الإجماع: 1.5,
}

export function computeWeightedGrade(critiques: Critique[] | undefined | null): number {
  if (!critiques || critiques.length === 0) return 0.5
  let sum = 0
  let wSum = 0
  for (const c of critiques) {
    const w = SCHOLAR_WEIGHT[c.scholar] ?? 1.0
    sum += c.grade * w
    wSum += w
  }
  return wSum > 0 ? sum / wSum : 0.5
}
