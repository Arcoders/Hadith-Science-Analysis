/**
 * Extractores por campo. Cada función recibe el texto completo de una
 * ترجمة de تقريب التهذيب (después de preprocessCorpus) y devuelve el campo
 * extraído o `null` si no se puede determinar con confianza.
 *
 * Filosofía: PREFERIR null antes que adivinar. Los entries con campos
 * críticos faltantes (layer / gradeText) caen al pool de "needs review"
 * en el orquestador, no al output final.
 */
import { stripTashkeelRaw } from './helpers.mts'

// ─── Ordinales árabes → número de طبقة ────────────────────────────────────
const ORDINAL_TO_LAYER: ReadonlyMap<string, number> = new Map([
  ['الأولى', 1], ['الأولي', 1], ['الاولى', 1], ['الاولي', 1],
  ['الثانية', 2], ['الثانيه', 2],
  ['الثالثة', 3], ['الثالثه', 3],
  ['الرابعة', 4], ['الرابعه', 4],
  ['الخامسة', 5], ['الخامسه', 5],
  ['السادسة', 6], ['السادسه', 6],
  ['السابعة', 7], ['السابعه', 7],
  ['الثامنة', 8], ['الثامنه', 8],
  ['التاسعة', 9], ['التاسعه', 9],
  ['العاشرة', 10], ['العاشره', 10],
])

// ─── Nombres descriptivos de طبقة (alternativos al ordinal) ───────────────
const NAMED_LAYER: ReadonlyArray<[RegExp, number]> = [
  [/صحابي/, 1],
  [/كبار التابعين/, 2],
  [/أوساط التابعين|اوساط التابعين/, 3],
  [/صغار التابعين/, 4],
  [/كبار أتباع التابعين|كبار اتباع التابعين/, 5],
  [/أوساط أتباع التابعين|اوساط اتباع التابعين/, 6],
  [/صغار أتباع التابعين|صغار اتباع التابعين/, 7],
]

/**
 * Extrae la طبقة (1-10) o null si no encuentra.
 * Reconoce: "من السادسة", "من السابعة", "صحابي", "كبار التابعين", etc.
 * Si encuentra múltiples, devuelve la primera ordinal explícita.
 */
export function extractLayer(text: string): number | null {
  const stripped = stripTashkeelRaw(text)

  // 1. Ordinal explícito ("من السادسة")
  for (const [ord, layer] of ORDINAL_TO_LAYER) {
    const ordStripped = stripTashkeelRaw(ord)
    if (
      stripped.includes(`من ${ordStripped}`) ||
      stripped.includes(`من كبار ${ordStripped}`) ||
      stripped.includes(`من صغار ${ordStripped}`) ||
      stripped.includes(`من اوساط ${ordStripped}`)
    ) {
      return layer
    }
  }

  // 2. Nombre descriptivo
  for (const [pattern, layer] of NAMED_LAYER) {
    if (pattern.test(stripped)) return layer
  }

  return null
}

// ─── Death / birth year extraction ────────────────────────────────────────
const ARABIC_WORD_NUMS: ReadonlyMap<string, number> = new Map([
  ['صفر', 0],
  ['واحد', 1], ['احد', 1], ['احدى', 1],
  ['اثنين', 2], ['اثنتين', 2], ['ثنتين', 2],
  ['ثلاث', 3], ['ثلاثة', 3],
  ['اربع', 4], ['اربعة', 4], ['أربع', 4], ['أربعة', 4],
  ['خمس', 5], ['خمسة', 5],
  ['ست', 6], ['ستة', 6],
  ['سبع', 7], ['سبعة', 7],
  ['ثمان', 8], ['ثمانية', 8], ['ثماني', 8],
  ['تسع', 9], ['تسعة', 9],
  ['عشر', 10], ['عشرة', 10], ['عشره', 10],
])

const ARABIC_TENS: ReadonlyMap<string, number> = new Map([
  ['عشرين', 20], ['عشرون', 20],
  ['ثلاثين', 30], ['ثلاثون', 30],
  ['اربعين', 40], ['اربعون', 40], ['أربعين', 40],
  ['خمسين', 50], ['خمسون', 50],
  ['ستين', 60], ['ستون', 60],
  ['سبعين', 70], ['سبعون', 70],
  ['ثمانين', 80], ['ثمانون', 80],
  ['تسعين', 90], ['تسعون', 90],
])

const ARABIC_HUNDREDS: ReadonlyMap<string, number> = new Map([
  ['مائة', 100], ['ماية', 100], ['مئة', 100],
  ['مائتين', 200], ['ماءتين', 200], ['مئتين', 200],
  ['ثلاثمائة', 300], ['ثلاث مائة', 300],
])

/** Convierte una secuencia de palabras árabes de número a entero. Devuelve null si no parsea. */
export function parseArabicYearWords(phrase: string): number | null {
  const clean = stripTashkeelRaw(phrase).replace(/\s+/g, ' ').trim()
  if (!clean) return null

  let total: number | null = null
  const tokens = clean.split(/[ و]+/).filter(Boolean)

  for (const tok of tokens) {
    let value: number | null = null
    if (ARABIC_HUNDREDS.has(tok)) value = ARABIC_HUNDREDS.get(tok)!
    else if (ARABIC_TENS.has(tok)) value = ARABIC_TENS.get(tok)!
    else if (ARABIC_WORD_NUMS.has(tok)) value = ARABIC_WORD_NUMS.get(tok)!
    if (value == null) continue
    total = (total ?? 0) + value
  }

  // Patrones compuestos: "تسع عشرة" (19), "ثلاث وعشرون" (23), "مائة وعشرين" (120)
  // El loop suma valores, pero "تسع عشرة" debe ser 9+10=19 ✓
  return total
}

/**
 * Extrae el año de fallecimiento (وفاة). Intenta digits primero, luego words.
 * Devuelve null si no encuentra patrón reconocible.
 */
export function extractDeathYear(text: string): number | null {
  const stripped = stripTashkeelRaw(text)

  // 1. Patrón digital. "مات في رجب سنة 198" → captura 198 (hasta 30 chars entre مات y سنة).
  //    Para "ت 219" no usamos \b (no funciona con árabe); usamos (?:^|[\s،,]) lookbehind.
  const digitPatterns: RegExp[] = [
    /مات.{0,30}?سنة\s*(\d{1,4})/,
    /توفي.{0,30}?سنة\s*(\d{1,4})/,
    /توفي\s*(\d{1,4})/,
    /(?:^|[\s،,])ت\s*[:.]?\s*(\d{1,4})(?=[\s،,.)]|$)/,
    /\(ت\s*(\d{1,4})\)/,
  ]
  for (const re of digitPatterns) {
    const m = stripped.match(re)
    if (m?.[1]) {
      const n = parseInt(m[1], 10)
      if (n >= 1 && n <= 400) return n
    }
  }

  // 2. Patrón word-form: "مات سنة تسع عشرة"
  const wordMatch = stripped.match(/مات سنة ([^.,،\n]{3,40})|توفي سنة ([^.,،\n]{3,40})/)
  const phrase = wordMatch?.[1] ?? wordMatch?.[2]
  if (phrase) {
    const n = parseArabicYearWords(phrase)
    if (n != null && n >= 1 && n <= 400) return n
  }

  return null
}

export function extractBirthYear(text: string): number | null {
  const stripped = stripTashkeelRaw(text)
  const m = stripped.match(/ولد سنة (\d{1,4})/) ?? stripped.match(/ولد (\d{1,4})/)
  if (m?.[1]) {
    const n = parseInt(m[1], 10)
    if (n >= 1 && n <= 400) return n
  }
  return null
}

// ─── City extraction from nisbah ──────────────────────────────────────────
const NISBAH_TO_CITY: ReadonlyMap<string, string> = new Map([
  ['المكي', 'مكة'],
  ['المدني', 'المدينة'],
  ['البصري', 'البصرة'],
  ['الكوفي', 'الكوفة'],
  ['الدمشقي', 'دمشق'],
  ['البغدادي', 'بغداد'],
  ['المصري', 'مصر'],
  ['اليمني', 'اليمن'],
  ['اليماني', 'اليمن'],
  ['الصنعاني', 'اليمن'],
  ['النيسابوري', 'نيسابور'],
  ['الأصبهاني', 'أصفهان'],
  ['الاصبهاني', 'أصفهان'],
  ['الإصفهاني', 'أصفهان'],
  ['الإصبهاني', 'أصفهان'],
  ['الرازي', 'الري'],
  ['الخراساني', 'خراسان'],
  ['الشامي', 'الشام'],
  ['الحمصي', 'الشام'],
  ['البخاري', 'بخارى'],
  ['السمرقندي', 'سمرقند'],
  ['الهروي', 'هراة'],
  ['المروزي', 'مرو'],
])

export function extractCity(text: string): string | null {
  const stripped = stripTashkeelRaw(text)
  for (const [nisbah, city] of NISBAH_TO_CITY) {
    if (stripped.includes(nisbah)) return city
  }
  return null
}

// ─── Grade extraction ─────────────────────────────────────────────────────
/**
 * Frases canónicas en orden de PRIORIDAD (más específica primero). El primer
 * match en el texto gana. Esto garantiza que "ثقة حافظ" no sea ensombrecida
 * por el match parcial de "ثقة".
 */
const GRADE_PHRASES: readonly string[] = [
  'ثقة ثبت حافظ',
  'ثقة ثبت',
  'ثقة حافظ',
  'ثقة إمام',
  'ثقة ضابط',
  'إمام حافظ',
  'صدوق تغير بآخره',
  'صدوق له أوهام',
  'صدوق يخطئ',
  'صدوق يهم',
  'صالح الحديث',
  'محله الصدق',
  'لين الحديث',
  'فيه لين',
  'ليس بالقوي',
  'فيه ضعف',
  'منكر الحديث',
  'ضعيف الحديث',
  'ضعيف جداً',
  'واهي الحديث',
  'متروك الحديث',
  'يضع الحديث',
  'مجهول العين',
  'مجهول الحال',
  'لا بأس به',
  'ثقة',
  'صدوق',
  'صالح',
  'مقبول',
  'ضعيف',
  'متروك',
  'كذاب',
  'وضاع',
  'متقن',
  'ثبت',
  'مجهول',
]

export function extractGradeText(text: string): string | null {
  const stripped = stripTashkeelRaw(text)
  for (const phrase of GRADE_PHRASES) {
    if (stripped.includes(phrase)) return phrase
  }
  return null
}

// ─── Name extraction ──────────────────────────────────────────────────────
/**
 * Extrae el nombre principal del entry. Heurística:
 *   1. Quita prefijo numérico ("3328 - ") si existe
 *   2. Toma todo hasta la primera coma
 *   3. Strip leading/trailing whitespace
 */
/**
 * Delimiters de campo en تقريب التهذيب. Incluye `،` clásico árabe + variantes
 * OCR (`»` guillemet derecho, `›` single-angle) + Western comma + ` › `.
 */
const FIELD_SEPARATOR = /[،,»›]/

export function extractName(text: string): string | null {
  const noPrefix = text.replace(/^\d+\s*[-—]\s*/, '').trim()
  const firstSep = noPrefix.search(FIELD_SEPARATOR)
  const namePart = firstSep > 0 ? noPrefix.slice(0, firstSep) : noPrefix.split(/\n/)[0]
  if (!namePart) return null
  const clean = namePart.trim()
  // Sanity: nombres muy largos sin separador encontrado son probable OCR fail
  // (párrafo bundleado). Cap 80 chars cubre nombres clásicos extendidos como
  // "عبد الله بن الزبير بن عيسى بن عبيد الله بن أسامة القرشي الأسدي" (~62) sin
  // dejar pasar el ruido (200+ chars típico de bundled paragraph).
  if (clean.length > 80) return null
  return clean.length > 0 ? clean : null
}

// ─── Aliases extraction ──────────────────────────────────────────────────
/**
 * Identifica كنى (أبو X, أم X) y nisbah comunes como aliases adicionales.
 * Útil para que el matcher resuelva "أبو الزناد" → entry completo.
 */
export function extractAliases(name: string, fullText: string): string[] {
  const aliases = new Set<string>()
  const stripped = stripTashkeelRaw(fullText)

  // كنية: "أبو X" / "أم X" en cualquier parte del entry
  const kunyahMatches = stripped.matchAll(/\b(أبو [ء-ي]+(?: [ء-ي]+)?)\b/g)
  for (const m of kunyahMatches) {
    if (m[1] && m[1] !== name) aliases.add(m[1])
  }
  const ummMatches = stripped.matchAll(/\b(أم [ء-ي]+)\b/g)
  for (const m of ummMatches) {
    if (m[1] && m[1] !== name) aliases.add(m[1])
  }

  return Array.from(aliases)
}
