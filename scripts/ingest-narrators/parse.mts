/**
 * Main تقريب التهذيب parser — segments the corpus into entries and applies the
 * extractors. Does NOT emit TypeScript; produces IntermediateRecord[] that the
 * validator and the emitter consume.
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
  /** Entry number in تقريب التهذيب (stable, used as sources.entry). */
  entry: number
  /** Raw entry text (after preprocessCorpus). */
  raw: string
  /** Primary name — first segment up to the first comma. */
  name: string | null
  /** Inferred aliases: كنى, common nisbah. */
  aliases: string[]
  /** طبقة 1..10 or null if it couldn't be determined. */
  layer: number | null
  /** Hijri year or null. */
  birth: number | null
  death: number | null
  /** City inferred from nisbah, or null. */
  city: string | null
  /** Canonical grade phrase found, or null. */
  gradeText: string | null
}

/**
 * Patterns for lines that are NOT entries — page numbers, section headers,
 * footnote bodies. Removed before segmenting.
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
 * Strategy 1 (classic): delimited "NN - " prefix. Works on الشاملة exports
 * that number each ترجمة.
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
 * Strategy 2 (narrative): each entry is A PARAGRAPH or phrase delimited by
 * `.\n` (period + newline) or a blank line. Manuscript OCR often uses `.\n`
 * as an implicit separator between tarjamah when there's no explicit numbering.
 *
 * A segment IS an entry if:
 *   - It has ≥ 30 chars of meaningful text
 *   - It contains a layer marker (`من ال*` or طبقة name) OR a grade phrase OR `مات سنة`
 *   - It does NOT start with a section header (`ذكر من اسمه`, `باب الـ`)
 */
function segmentNarrative(cleaned: string): { entry: number; text: string }[] {
  // Strip noise lines first, then re-join (preserving newlines)
  const filtered = cleaned
    .split('\n')
    .filter((l) => !isNoiseLine(l))
    .join('\n')

  // Insert §BREAK§ markers at THREE positions:
  //   1. Where there were blank lines (strong boundary)
  //   2. After `.\n` (period + newline = typical end-of-entry in OCR)
  //   3. After `.»\n` (period + close-quote + newline)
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
    if (block.length > 800) continue // paragraphs too long = multi-entry or intro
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
 * Segments the corpus into entries. Tries two strategies in order:
 *   1. Numeric-prefix ("NNNN - name") — classic
 *   2. Narrative — paragraph-based, OCR-friendly
 *
 * Returns each entry with its number (real or synthetic) and text block.
 */
export function segmentEntries(corpus: string): { entry: number; text: string }[] {
  const cleaned = preprocessCorpus(corpus)
  const numeric = segmentByNumericPrefix(cleaned)
  const narrative = segmentNarrative(cleaned)

  // We prefer numeric (real IDs) ONLY if it finds at least half of what
  // narrative detects. If numeric << narrative, what it detected is probably
  // spurious numbers (page numbers, footnotes), not entries.
  if (numeric.length >= 10 && numeric.length >= narrative.length * 0.5) {
    return numeric
  }
  return narrative
}

/**
 * Applies the extractors to a segmented entry.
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
 * End-to-end parser: corpus → IntermediateRecord[].
 */
export function parseTaqrib(corpus: string): IntermediateRecord[] {
  const segments = segmentEntries(corpus)
  return segments.map(parseEntry)
}

/**
 * Diagnostic — useful when a run fails by finding 0 entries.
 * Returns the first portion of the normalized corpus so the operator can see
 * what the preprocessor found.
 */
export function diagnosePreprocess(corpus: string, chars = 800): string {
  return stripTashkeelRaw(preprocessCorpus(corpus)).slice(0, chars)
}
