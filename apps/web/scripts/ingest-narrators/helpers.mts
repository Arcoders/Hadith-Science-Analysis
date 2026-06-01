/**
 * Normalization utilities for الشاملة text.
 *
 * These functions do NOT replicate the engine's (`stripTashkeel`/`normName`) —
 * those are designed for matching within the runtime. Here we clean the corpus
 * raw text before the structural parsing.
 */

/** Map of Arabic-Indic and extended-Hindi digits to Western. */
const DIGIT_MAP: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
}

export function normalizeDigits(s: string): string {
  return s.replace(/[٠-٩۰-۹]/g, (c) => DIGIT_MAP[c] ?? c)
}

/** Strips BOM, normalizes CRLF, collapses multiple spaces. */
export function normalizeWhitespace(s: string): string {
  return s
    .replace(/^﻿/, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
}

/**
 * Strips الشاملة markers that pollute the text:
 *   [ص ١٢٣]     page marker
 *   (ج 1 ص 200) volume and page reference
 *   (١)         stray footnote
 *   ¤ § ‖       separator glyphs
 */
export function stripShamelaMarkers(s: string): string {
  return s
    .replace(/\[\s*ص\s*[\d٠-٩]+\s*\]/g, '')
    .replace(/\(\s*ج\s*[\d٠-٩]+\s*ص\s*[\d٠-٩]+\s*\)/g, '')
    .replace(/\([\d٠-٩]{1,3}\)/g, '')
    .replace(/\[[\d٠-٩]{1,3}\]/g, '')
    .replace(/[¤§‖]/g, '')
    .replace(/-{3,}/g, '')
}

/** Removes tashkeel (Arabic diacritics) without touching the structure. */
export function stripTashkeelRaw(s: string): string {
  return s.replace(/[ً-ٰٟۖ-ٰۭ]/g, '')
}

/** Returns true if the string contains any Arabic letter. */
export function hasArabic(s: string): boolean {
  return /[ا-ي]/.test(s)
}

/**
 * OCR of Arabic manuscripts frequently confuses Arabic letters with their
 * Urdu/Persian variants. This normalization maps them back to pure Arabic
 * so that the extractors and the matcher work.
 */
const URDU_TO_ARABIC: Record<string, string> = {
  ی: 'ي',
  ک: 'ك',
  ھ: 'ه',
  ں: 'ن',
  ٱ: 'ا',
  پ: 'ب',
  چ: 'ج',
  ژ: 'ز',
  گ: 'ك',
}

export function normalizeArabicScript(s: string): string {
  return s.replace(/[یکھںٱپچژگ]/g, (c) => URDU_TO_ARABIC[c] ?? c)
}

/** Full recommended pre-processing before the entries parser. */
export function preprocessCorpus(raw: string): string {
  return normalizeArabicScript(
    normalizeWhitespace(stripShamelaMarkers(normalizeDigits(raw))),
  ).trim()
}
