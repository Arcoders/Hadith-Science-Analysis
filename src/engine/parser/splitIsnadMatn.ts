/**
 * splitIsnadMatn — separates the إسناد from the متن in the full Arabic text of
 * a hadith. Literal port of c:/SONA/js/api.js:91-152. It is domain logic
 * (علم الحديث), not network infrastructure → lives in engine/parser.
 */

/** Markers that signal the start of the متن (end of the إسناد). */
export const MATN_MARKERS: readonly string[] = [
  'أَنَّ رَسُولَ اللَّهِ',
  'أن رسول الله',
  'قَالَ رَسُولُ اللَّهِ',
  'قال رسول الله',
  'عَنِ النَّبِيِّ',
  'عن النبي',
  'عَنِ النَّبِيِّ صَلَّى',
  'أَنَّ النَّبِيَّ',
  'أن النبي',
  'سَمِعْتُ رَسُولَ',
  'سمعت رسول',
  'قَالَ سَمِعْتُ النَّبِيَّ',
  'يَقُولُ',
  'يقول',
  'قَالَ كَانَ',
]

/** صيغ الأداء that mark the end of the إسناد (fallback). */
const ISNAD_END_WORDS: readonly RegExp[] = [/قَالَ[:،]?\s/, /قَالَتْ[:،]?\s/]

export interface SplitResult {
  isnad: string
  matn: string
}

export function splitIsnadMatn(fullText: string): SplitResult {
  if (!fullText) return { isnad: '', matn: '' }

  let splitIdx = -1

  // Find the nearest متن marker
  for (const marker of MATN_MARKERS) {
    const idx = fullText.indexOf(marker)
    if (idx > 0 && (splitIdx === -1 || idx < splitIdx)) {
      splitIdx = idx
    }
  }

  // Fallback: «قال:» after at least a quarter of the text
  if (splitIdx === -1) {
    const minPos = Math.floor(fullText.length * 0.25)
    for (const re of ISNAD_END_WORDS) {
      const match = fullText.slice(minPos).search(re)
      if (match !== -1) {
        splitIdx = minPos + match
        break
      }
    }
  }

  if (splitIdx <= 10) {
    // Short text or split failure — everything is متن
    return { isnad: '', matn: fullText }
  }

  let isnad = fullText.slice(0, splitIdx).trim()
  const matn = fullText.slice(splitIdx).trim()

  // Append «قال:» to the end of the إسناد if missing
  if (!isnad.endsWith(':') && !isnad.endsWith('،') && !isnad.endsWith('قال')) {
    isnad += ' قال:'
  }

  return { isnad, matn }
}
