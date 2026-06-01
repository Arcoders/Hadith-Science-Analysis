/**
 * Arabic name normalization. Literal port of narrators.js:1286-1346.
 *
 * CRITICAL piece — the §IBN§ guard and the tanwīn nūn handling ([narrators.js:1326-1332])
 * took time to calibrate. Do NOT modify without a parity test backing it.
 */
import { ALIASES } from './aliases'

export function stripTashkeel(s: string | null | undefined): string {
  return (s || '').replace(/[ً-ٰٟۖ-ۭ]/g, '')
}

export function normalizeSpaces(s: string | null | undefined): string {
  return (s || '').replace(/\s+/g, ' ').trim()
}

export function unifyArabicLetters(s: string | null | undefined): string {
  return (s || '')
    .replace(/[آأإٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[ؐ-ًؚ-ٟۖ-ۭ]/g, '')
}

/**
 * Full-text normalization for matn/isnad SEARCH: strip tashkeel, unify Arabic
 * letters (آأإٱ→ا, ى→ي, ة→ه, …) and collapse spaces. Unlike {@link normName} it
 * does NOT drop isnad verbs/honorifics or resolve aliases, so it preserves the
 * متن wording — searching with or without tashkeel matches the same hadith.
 * Single source of the FTS normalization (ADR-013): the app writes the `*_norm`
 * columns with this; Postgres only indexes them.
 */
export function normText(input: string | null | undefined): string {
  return normalizeSpaces(unifyArabicLetters(stripTashkeel(input)))
}

export function normName(input: string | null | undefined): string {
  if (!input) return ''
  let n = stripTashkeel(input)
  n = unifyArabicLetters(n)
  n = normalizeSpaces(n)
  n = n.replace(
    /\b(?:قال|حدثنا|حدثني|اخبرنا|اخبرني|انبانا|انباني|سمعت|عن|ان|في|عند|كتب الي)\b/g,
    '',
  )
  n = n.replace(
    /\b(?:رضي الله عنه|رضي الله عنها|رضي الله عنهما|عليه السلام|رحمه الله|صلي الله عليه وسلم|صلى الله عليه وسلم)\b/g,
    '',
  )
  n = n.replace(/\b(?:الله عنه|الله عنها|الله عنهما)\b/g, '')
  n = n.replace(/\bإبن\b/g, 'ابن').replace(/\bبن\b/g, 'ابن')
  n = n.replace(/\b(?:ابي|ابا)\b/g, 'ابو')
  n = n.replace(/\b(?:مولى|الإمام|الامام|الشيخ|الحافظ|الحجه|الحجة|صاحب|الفقيه|القاضي)\b/g, '')

  // §IBN§ guard + removal of the final نون التنوين
  n = n.replace(/\bابن\b/g, '§IBN§')
  n = n.replace(/\b(\S+)ن\b/g, (m, stem: string) => {
    if (['م', 'ع', 'أ', 'ل', 'ك'].includes(stem)) return m
    return stem
  })
  n = n.replace(/§IBN§/g, 'ابن')

  // Alias resolution after all normalization
  const normalized = normalizeSpaces(n).trim()
  for (const aliasRaw of Object.keys(ALIASES)) {
    const aliasNorm = unifyArabicLetters(stripTashkeel(aliasRaw))
      .replace(/\bبن\b/g, 'ابن')
      .replace(/\b(?:ابي|ابا)\b/g, 'ابو')
    if (normalized === aliasNorm || normalized.startsWith(aliasNorm + ' ')) {
      const fullNameRaw = ALIASES[aliasRaw]
      if (fullNameRaw) {
        n = unifyArabicLetters(stripTashkeel(fullNameRaw)).replace(/\bبن\b/g, 'ابن')
      }
      break
    }
  }

  return normalizeSpaces(n)
}
