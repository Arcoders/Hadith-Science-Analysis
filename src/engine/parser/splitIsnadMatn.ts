/**
 * splitIsnadMatn — separa el إسناد del متن en el texto árabe completo de un
 * hadith. Port literal de c:/SONA/js/api.js:91-152. Es lógica de dominio
 * (علم الحديث), no infraestructura de red → vive en engine/parser.
 */

/** Marcadores que señalan el inicio del متن (fin del إسناد). */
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

/** صيغ الأداء que marcan el fin del إسناد (fallback). */
const ISNAD_END_WORDS: readonly RegExp[] = [/قَالَ[:،]?\s/, /قَالَتْ[:،]?\s/]

export interface SplitResult {
  isnad: string
  matn: string
}

export function splitIsnadMatn(fullText: string): SplitResult {
  if (!fullText) return { isnad: '', matn: '' }

  let splitIdx = -1

  // Busca el marcador de متن más cercano
  for (const marker of MATN_MARKERS) {
    const idx = fullText.indexOf(marker)
    if (idx > 0 && (splitIdx === -1 || idx < splitIdx)) {
      splitIdx = idx
    }
  }

  // Fallback: «قال:» después de al menos un cuarto del texto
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
    // Texto corto o fallo de separación — todo es متن
    return { isnad: '', matn: fullText }
  }

  let isnad = fullText.slice(0, splitIdx).trim()
  const matn = fullText.slice(splitIdx).trim()

  // Añade «قال:» al final del إسناد si falta
  if (!isnad.endsWith(':') && !isnad.endsWith('،') && !isnad.endsWith('قال')) {
    isnad += ' قال:'
  }

  return { isnad, matn }
}
