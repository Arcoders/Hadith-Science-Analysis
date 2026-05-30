/**
 * MSW handlers para el API de hadith. Devuelven la forma real
 * `{ data: { contents: { arab, number } } }` con un texto que `splitIsnadMatn`
 * puede separar (contiene «سَمِعْتُ رَسُولَ» como marcador de متن).
 */
import { http, HttpResponse } from 'msw'
import { HADITH_API_BASE } from '../../engine'

/** Bukhari #1 — إنما الأعمال بالنيات (con إسناد real). */
export const BUKHARI_1_ARAB =
  'حَدَّثَنَا الْحُمَيْدِيُّ عَبْدُ اللَّهِ بْنُ الزُّبَيْرِ قَالَ حَدَّثَنَا سُفْيَانُ قَالَ ' +
  'حَدَّثَنَا يَحْيَى بْنُ سَعِيدٍ الْأَنْصَارِيُّ عَنْ عَلْقَمَةَ بْنِ وَقَّاصٍ اللَّيْثِيِّ ' +
  'عَنْ عُمَرَ بْنِ الْخَطَّابِ سَمِعْتُ رَسُولَ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ يَقُولُ ' +
  'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى'

export const handlers = [
  http.get(`${HADITH_API_BASE}/books/:collection/:number`, ({ params }) => {
    const number = Number(params['number'])
    const arab = number === 1 ? BUKHARI_1_ARAB : `${BUKHARI_1_ARAB} (رقم ${number})`
    return HttpResponse.json({
      data: {
        name: String(params['collection']),
        id: number,
        contents: { number, arab, id: number },
      },
    })
  }),
]

/** Handler que simula error 500 (para tests de fallo). */
export const errorHandler = http.get(
  `${HADITH_API_BASE}/books/:collection/:number`,
  () => new HttpResponse(null, { status: 500 }),
)
