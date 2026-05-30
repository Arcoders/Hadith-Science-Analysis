/**
 * Parser principal de تقريب التهذيب — segmenta el corpus en entries y aplica
 * los extractores. NO emite TypeScript; produce IntermediateRecord[] que el
 * validator y el emitter consumen.
 */
import {
  extractLayer,
  extractDeathYear,
  extractBirthYear,
  extractCity,
  extractGradeText,
  extractName,
  extractAliases,
} from './extract.mts'
import { preprocessCorpus, stripTashkeelRaw } from './helpers.mts'

export interface IntermediateRecord {
  /** Número de entry en تقريب التهذيب (estable, sirve como sources.entry). */
  entry: number
  /** Texto raw del entry (después de preprocessCorpus). */
  raw: string
  /** Nombre principal — primer segmento hasta la primera coma. */
  name: string | null
  /** Aliases inferidos: كنى, nisbah comunes. */
  aliases: string[]
  /** طبقة 1..10 o null si no se pudo determinar. */
  layer: number | null
  /** Año hijri o null. */
  birth: number | null
  death: number | null
  /** Ciudad inferida desde nisbah, o null. */
  city: string | null
  /** Frase canónica de grado encontrada, o null. */
  gradeText: string | null
}

/**
 * Patrones de líneas que NO son entries — page numbers, headers de sección,
 * footnote bodies. Se eliminan antes de segmentar.
 */
const NOISE_LINE_PATTERNS: readonly RegExp[] = [
  /^\s*\d{1,5}\s*$/, // standalone digits (page numbers)
  /^\s*ذكر من اسمه/, // section headers like "ذكر من اسمه حكيم"
  /^\s*[خمدتسق]{1,8}\s*$/, // standalone rumūz line (book attribution abbreviations)
  /^\s*[؀-ۿ]{1,3}\s*$/, // very short Arabic snippets (likely OCR noise)
  /^\s*[-=_]{3,}\s*$/, // separator lines
  /^\s*\([^)]{0,40}\)\s*$/, // standalone short parenthesized notes
]

function isNoiseLine(line: string): boolean {
  const trimmed = line.trim()
  if (trimmed.length === 0) return false // blank lines kept as separators
  return NOISE_LINE_PATTERNS.some((p) => p.test(trimmed))
}

/**
 * Estrategia 1 (clásica): "NN - " prefix delimitado. Funciona en exports de
 * الشاملة que numeran cada ترجمة.
 */
function segmentByNumericPrefix(cleaned: string): { entry: number; text: string }[] {
  const segments: { entry: number; text: string }[] = []
  const entryRegex = /^(\d{1,5})\s*[-—]\s*([^\n]+(?:\n(?!\d{1,5}\s*[-—])[^\n]+)*)/gm
  let match: RegExpExecArray | null
  while ((match = entryRegex.exec(cleaned)) !== null) {
    const num = parseInt(match[1]!, 10)
    const text = match[0].trim()
    if (text.length >= 20) segments.push({ entry: num, text })
  }
  return segments
}

/**
 * Estrategia 2 (narrativa): cada entry es UN PÁRRAFO o frase delimitada por
 * `.\n` (period + newline) o blank line. OCR de manuscritos suele usar `.\n`
 * como separador implícito entre tarjamah cuando no hay numeración explícita.
 *
 * Un segmento ES entry si:
 *   - Tiene ≥ 30 chars de texto significativo
 *   - Contiene un layer marker (`من ال*` o nombre de طبقة) O grade phrase O `مات سنة`
 *   - NO empieza con header de sección (`ذكر من اسمه`, `باب الـ`)
 */
function segmentNarrative(cleaned: string): { entry: number; text: string }[] {
  // Strip noise lines first, then re-join (preservando newlines)
  const filtered = cleaned
    .split('\n')
    .filter((l) => !isNoiseLine(l))
    .join('\n')

  // Inserta marcadores §BREAK§ en TRES posiciones:
  //   1. Donde había blank lines (boundary fuerte)
  //   2. Después de `.\n` (period + newline = end-of-entry típico en OCR)
  //   3. Después de `.»\n` (period + close-quote + newline)
  const withBoundaries = filtered
    .replace(/\n{2,}/g, '\n§BREAK§\n')
    .replace(/([.,،»])\s*\n(?=[ابتثجحخدذرزسشصضطظعغفقكلمنهوياأإآ])/g, '$1\n§BREAK§\n')

  const blocks = withBoundaries
    .split(/§BREAK§/g)
    .map((b) => b.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean)

  const segments: { entry: number; text: string }[] = []
  let counter = 0

  const layerHint = /من (?:الأولى|الثانية|الثالثة|الرابعة|الخامسة|السادسة|السابعة|الثامنة|التاسعة|العاشرة|الاولى|الاولي)|صحابي|كبار التابعين|أوساط التابعين|صغار التابعين|كبار أتباع التابعين|أتباع التابعين/
  const gradeHint = /ثقة|صدوق|ضعيف|متروك|مجهول|مقبول|لين|كذاب|وضاع|منكر/
  const deathHint = /مات سنة|توفي سنة|توفي |\bت\s*\d+/
  const sectionHeader = /^(?:ذكر من اسمه|باب |حرف )/
  const continuationStart = /^(?:وقال|وقيل|قال|قيل|وكان|كان|روى|يروي|أخرج|يقال|انظر|راجع)/

  for (const block of blocks) {
    if (block.length < 30) continue
    if (block.length > 800) continue // párrafos demasiado largos = multi-entry o intro
    if (sectionHeader.test(block)) continue
    if (continuationStart.test(block)) continue
    const hasIndicator =
      layerHint.test(block) || gradeHint.test(block) || deathHint.test(block)
    if (!hasIndicator) continue
    counter++
    segments.push({ entry: counter, text: block })
  }

  return segments
}

/**
 * Segmenta el corpus en entries. Intenta dos estrategias en orden:
 *   1. Numeric-prefix ("NNNN - name") — clásico
 *   2. Narrative — paragraph-based, OCR-friendly
 *
 * Devuelve cada entry con su número (real o sintético) y bloque de texto.
 */
export function segmentEntries(corpus: string): { entry: number; text: string }[] {
  const cleaned = preprocessCorpus(corpus)
  const numeric = segmentByNumericPrefix(cleaned)
  const narrative = segmentNarrative(cleaned)

  // Preferimos numeric (IDs reales) SOLO si encuentra al menos la mitad de
  // lo que detecta narrative. Si numeric << narrative, probablemente lo que
  // detectó son números espurios (page numbers, footnotes) y no entries.
  if (numeric.length >= 10 && numeric.length >= narrative.length * 0.5) {
    return numeric
  }
  return narrative
}

/**
 * Aplica los extractores a un entry segmentado.
 */
export function parseEntry(seg: { entry: number; text: string }): IntermediateRecord {
  const name = extractName(seg.text)
  return {
    entry: seg.entry,
    raw: seg.text,
    name,
    aliases: name ? extractAliases(name, seg.text) : [],
    layer: extractLayer(seg.text),
    birth: extractBirthYear(seg.text),
    death: extractDeathYear(seg.text),
    city: extractCity(seg.text),
    gradeText: extractGradeText(seg.text),
  }
}

/**
 * Parser end-to-end: corpus → IntermediateRecord[].
 */
export function parseTaqrib(corpus: string): IntermediateRecord[] {
  const segments = segmentEntries(corpus)
  return segments.map(parseEntry)
}

/**
 * Diagnóstico — útil cuando una corrida falla por encontrar 0 entries.
 * Devuelve la primera porción del corpus normalizado para que el operador
 * vea qué encontró el preprocessor.
 */
export function diagnosePreprocess(corpus: string, chars = 800): string {
  return stripTashkeelRaw(preprocessCorpus(corpus)).slice(0, chars)
}
