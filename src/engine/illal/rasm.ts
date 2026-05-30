/**
 * Rasm skeleton — مهمل (sin نقط/إعجام). Dos nombres con el MISMO rasm pero
 * نقط distintos son candidatos a تصحيف (error de إعجام del ناسخ). Ej:
 *   حُرَيز / جَرير، بِشر / بُسر، سُلَيم / سُلَيمان (no), خِراش / حِراش.
 *
 * Agrupa las letras que comparten الرسم وتختلف بالإعجام، normaliza tashkeel y
 * unifica formas. Construido sobre stripTashkeel del matcher.
 */
import { stripTashkeel } from '../matching/normalize'

/** Mapa letra → representante del grupo de rasm (إهمال الإعجام). */
const RASM_GROUPS: ReadonlyArray<readonly [string, string]> = [
  ['بتثنيئىی', 'ٮ'], // dientes: ب ت ث ن ي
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
 * Esqueleto rasm de un nombre: tashkeel fuera, cada letra mapeada a su grupo
 * de إهمال, espacios colapsados. Cacheado por nombre.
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
