/**
 * Domain constants — literal port of c:/SONA/js/config.js (do not retune
 * without a justification documented in CALIBRATION.md).
 */
import type { GeoPoint } from './types'

export const GEO: Readonly<Record<string, GeoPoint>> = {
  المدينة: { lat: 24.468, lon: 39.614 },
  مكة: { lat: 21.389, lon: 39.857 },
  الكوفة: { lat: 32.03, lon: 44.4 },
  البصرة: { lat: 30.5, lon: 47.8 },
  دمشق: { lat: 33.5, lon: 36.3 },
  بغداد: { lat: 33.315, lon: 44.367 },
  الري: { lat: 35.7, lon: 51.4 },
  خراسان: { lat: 35.0, lon: 61.0 },
  نيسابور: { lat: 36.217, lon: 58.797 },
  مصر: { lat: 30.044, lon: 31.236 },
  الأندلس: { lat: 37.889, lon: -4.779 },
  اليمن: { lat: 15.369, lon: 44.191 },
  الشام: { lat: 33.5, lon: 36.3 },
  الجزيرة: { lat: 36.32, lon: 40.14 },
  أصفهان: { lat: 32.661, lon: 51.68 },
  هراة: { lat: 34.352, lon: 62.204 },
  مرو: { lat: 37.594, lon: 61.834 },
  بخارى: { lat: 39.768, lon: 64.422 },
  سمرقند: { lat: 39.654, lon: 66.975 },
}

export const GRADE_MAP: Readonly<Record<string, number>> = {
  'ثقة حافظ': 0.97,
  'ثقة ثبت حافظ': 0.97,
  'ثقة إمام': 0.96,
  'ثقة ضابط': 0.95,
  'ثقة ثبت': 0.94,
  ثقة: 0.9,
  ثبت: 0.92,
  'إمام حافظ': 0.95,
  متقن: 0.88,
  صدوق: 0.75,
  'لا بأس به': 0.75,
  'صالح الحديث': 0.72,
  صالح: 0.7,
  'محله الصدق': 0.68,
  'صدوق يخطئ': 0.6,
  'صدوق له أوهام': 0.58,
  'صدوق يهم': 0.57,
  'صدوق تغير بآخره': 0.55,
  مقبول: 0.55,
  'لين الحديث': 0.45,
  'فيه لين': 0.45,
  'ليس بالقوي': 0.42,
  'فيه ضعف': 0.4,
  ضعيف: 0.3,
  'ضعيف الحديث': 0.3,
  'منكر الحديث': 0.2,
  'ضعيف جداً': 0.15,
  'واهي الحديث': 0.1,
  متروك: 0.05,
  'متروك الحديث': 0.05,
  كذاب: 0.0,
  وضاع: 0.0,
  'يضع الحديث': 0.0,
  'مجهول العين': 0.3,
  'مجهول الحال': 0.4,
  مجهول: 0.35,
}

export const VERB_SCORES: Readonly<Record<string, number>> = {
  حدثنا: 1.0,
  حدثني: 1.0,
  سمعت: 1.0,
  أخبرنا: 0.9,
  أخبرني: 0.9,
  أنبأنا: 0.85,
  أنبأني: 0.85,
  ناولنا: 0.8,
  قرأت: 0.85,
  'كتب إلي': 0.8,
  قال: 0.65,
  ذكر: 0.6,
  عن: 0.7,
  ابن: 0.65,
}

export const TABAQAT: readonly string[] = [
  '',
  'الصحابة',
  'كبار التابعين',
  'أوساط التابعين',
  'صغار التابعين',
  'أتباع التابعين (الكبار)',
  'أتباع التابعين (الأوساط)',
  'أتباع التابعين (الصغار)',
  'الطبقة الثامنة',
  'الطبقة التاسعة',
  'الطبقة العاشرة',
]

export const WORDS: readonly string[] = (
  'قال الراوي يذكرون مثالاً في فضل العلم والعمل والصدق والإحسان والعدل ' +
  'والرحمة والخلق الكريم والصبر والشكر والتوبة والاستغفار والذكر والدعاء ' +
  'والصلاة والزكاة والصيام والحج والجهاد والأمر بالمعروف والنهي عن المنكر'
).split(' ')

export const DIACS: readonly string[] = ['َ', 'ُ', 'ِ', 'ْ', 'ً', 'ٌ', 'ٍ']

export const COLLECTIONS: Readonly<Record<string, string>> = {
  bukhari: 'صحيح البخاري',
  muslim: 'صحيح مسلم',
  abudawud: 'سنن أبي داود',
  tirmidhi: 'جامع الترمذي',
  nasai: 'سنن النسائي',
  ibnmajah: 'سنن ابن ماجه',
}

export const HADITH_API_BASE = 'https://api.hadith.gading.dev'

/**
 * السلسلة الذهبية — مالك عن نافع عن ابن عمر. Reference golden case for the
 * sidebar's "ذهبي" button (c:/SONA/js/app.js:208).
 */
export const GOLDEN_ISNAD =
  'حدثنا إسحاق بن راهويه حدثنا مالك بن أنس عن نافع مولى ابن عمر عن عبد الله بن عمر قال:'
export const GOLDEN_MATN = 'إنما الأعمال بالنيات وإنما لكل امرئ ما نوى.'

export const DEFAULT_WEIGHTS: Weights = { w1: 0.3, w2: 0.3, w3: 0.15, w4: 0.15, w5: 0.1 }

/**
 * Classic thresholds from the legacy JS. They replicate engine.js:323 exactly.
 * F5 re-calibrates them; the resulting profile lives in `constants.calibrated.ts`.
 */
export const DEFAULT_THRESHOLDS: ClassifyThresholds = {
  sahih: 85,
  hasan: 70,
  hasanLighairih: 55,
  daif: 40,
  daifJiddan: 25,
  rijalFloor: 0.85,
  meetFloor: 0.75,
  rijalHasanFloor: 0.7,
}

export const DEFAULT_PROFILE: CalibrationProfile = {
  weights: DEFAULT_WEIGHTS,
  thresholds: DEFAULT_THRESHOLDS,
}

import type { Weights, ClassifyThresholds, CalibrationProfile } from './types'
