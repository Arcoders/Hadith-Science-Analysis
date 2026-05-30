/**
 * analyzeMatn — heurísticas básicas de calidad del متن.
 * Port literal de engine.js:180-208. F2 preserva el algoritmo; F12+ añade
 * detección de إدراج / غرابة estructural.
 */
import type { MatnAnalysis } from '../types'
import { stripTashkeel } from '../matching/normalize'

export function analyzeMatn(matn: string | null | undefined): MatnAnalysis {
  if (!matn || !matn.trim()) return { score: 0.8, notes: ['لا متن — درجة افتراضية'] }
  const m = stripTashkeel(matn)
  const notes: string[] = []
  let score = 1.0

  if (m.length > 800) {
    score -= 0.1
    notes.push(`طول المتن ${m.length} حرفاً — طويل نسبياً`)
  }
  if (m.length > 1200) {
    score -= 0.08
    notes.push('متن طويل جداً — يستلزم مراجعة')
  }

  const nums = (m.match(/\d+/g) || []).length
  if (nums > 5) {
    score -= 0.08
    notes.push(`${nums} رقم في المتن — غير معهود`)
  }

  const words = m.split(/\s+/).filter(Boolean)
  const longWords = words.filter((w) => w.length > 12).length
  const longRatio = words.length ? longWords / words.length : 0
  if (longRatio > 0.15) {
    score -= 0.06
    notes.push('نسبة مرتفعة من الألفاظ الغريبة')
  }

  const unique = new Set(words).size
  const dupRatio = words.length > 5 ? 1 - unique / words.length : 0
  if (dupRatio > 0.4) {
    score -= 0.05
    notes.push('تكرار مفرط في المتن')
  }

  score = Math.min(1.0, Math.max(0.3, score))
  if (!notes.length) notes.push('متن سليم ظاهراً')
  return { score, notes }
}
