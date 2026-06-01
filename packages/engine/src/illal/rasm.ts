/**
 * Rasm skeleton — مهمل (no نقط/إعجام). Two names with the SAME rasm but
 * different نقط are candidates for تصحيف (a ناسخ's إعجام error). E.g.:
 *   حُرَيز / جَرير، بِشر / بُسر، سُلَيم / سُلَيمان (no), خِراش / حِراش.
 *
 * Groups letters that share الرسم وتختلف بالإعجام, normalizes tashkeel and
 * unifies forms. Built on the matcher's stripTashkeel.
 */
import { stripTashkeel } from '../matching/normalize'

/** Letter → rasm-group representative map (إهمال الإعجام). */
const RASM_GROUPS: ReadonlyArray<readonly [string, string]> = [
  ['بتثنيئىی', 'ٮ'], // teeth: ب ت ث ن ي
  ['جحخ', 'ح'],
  ['دذ', 'د'],
  ['رز', 'ر'],
  ['سش', 'س'],
  ['صض', 'ص'],
  ['طظ', 'ط'],
  ['عغ', 'ع'],
  ['فق', 'ٯ'],
  ['ةه', 'ه'],
  ['أإآاٱ', 'ا'],
  ['ؤو', 'و'],
  ['كگ', 'ك'],
]

const LETTER_TO_REP = new Map<string, string>()
for (const [group, rep] of RASM_GROUPS) {
  for (const ch of group) LETTER_TO_REP.set(ch, rep)
}

const _cache = new Map<string, string>()

/**
 * Rasm skeleton of a name: tashkeel removed, each letter mapped to its إهمال
 * group, spaces collapsed. Cached by name.
 */
export function rasmSkeleton(name: string): string {
  const cached = _cache.get(name)
  if (cached !== undefined) return cached
  const stripped = stripTashkeel(name)
  let out = ''
  for (const ch of stripped) {
    if (ch === ' ') {
      out += ' '
      continue
    }
    out += LETTER_TO_REP.get(ch) ?? ch
  }
  const result = out.replace(/\s+/g, ' ').trim()
  _cache.set(name, result)
  return result
}
