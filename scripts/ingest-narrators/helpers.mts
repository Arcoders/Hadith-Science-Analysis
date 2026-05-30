/**
 * Utilidades de normalización para texto de la الشاملة.
 *
 * Estas funciones NO replican las del engine (`stripTashkeel`/`normName`) —
 * aquellas están diseñadas para matching dentro del runtime. Aquí limpiamos
 * texto raw del corpus antes del parsing estructural.
 */

/** Mapa de dígitos árabe-índicos (Arabic-Indic) y hindi-extendidos a Western. */
const DIGIT_MAP: Record<string, string> = {
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
  '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
  '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
  '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
}

export function normalizeDigits(s: string): string {
  return s.replace(/[٠-٩۰-۹]/g, (c) => DIGIT_MAP[c] ?? c)
}

/** Elimina BOM, normaliza CRLF, colapsa espacios múltiples. */
export function normalizeWhitespace(s: string): string {
  return s
    .replace(/^﻿/, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
}

/**
 * Elimina marcadores de la الشاملة que ensucian el texto:
 *   [ص ١٢٣]     marcador de página
 *   (ج 1 ص 200) referencia a volumen y página
 *   (١)         nota al pie suelta
 *   ¤ § ‖       glifos de separación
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

/** Quita tashkeel (diacríticos árabes) sin tocar la estructura. */
export function stripTashkeelRaw(s: string): string {
  return s.replace(/[ً-ٰٟۖ-ٰۭ]/g, '')
}

/** Devuelve true si la cadena contiene cualquier letra árabe. */
export function hasArabic(s: string): boolean {
  return /[ا-ي]/.test(s)
}

/**
 * OCR de manuscritos árabes con frecuencia confunde letras árabes con sus
 * variantes urdu/persas. Esta normalización las mapea de vuelta a árabe puro
 * para que los extractores y el matcher funcionen.
 */
const URDU_TO_ARABIC: Record<string, string> = {
  'ی': 'ي',
  'ک': 'ك',
  'ھ': 'ه',
  'ں': 'ن',
  'ٱ': 'ا',
  'پ': 'ب',
  'چ': 'ج',
  'ژ': 'ز',
  'گ': 'ك',
}

export function normalizeArabicScript(s: string): string {
  return s.replace(/[یکھںٱپچژگ]/g, (c) => URDU_TO_ARABIC[c] ?? c)
}

/** Pre-procesamiento completo recomendado antes del parser de entries. */
export function preprocessCorpus(raw: string): string {
  return normalizeArabicScript(
    normalizeWhitespace(stripShamelaMarkers(normalizeDigits(raw))),
  ).trim()
}
