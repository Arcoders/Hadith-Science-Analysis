/**
 * تفاصيل المعايير الخمسة. Port literal de c:/SONA/js/education.js:47-104
 * (CRITERIA_DETAIL).
 */
export interface CriterionExample {
  e: string
  v: string
  c: 'ok' | 'warn' | 'bad'
}

export interface CriterionDetail {
  id: string
  icon: string
  title: string
  arTitle: string
  scholarRule: string
  howCalculated: string
  formula: string
  examples: readonly CriterionExample[]
}

export const CRITERIA_DETAIL: readonly CriterionDetail[] = [
  {
    id: 'w1',
    icon: '🤝',
    title: 'شرط الاتصال',
    arTitle: 'الاتصال ولقاء الرواة',
    scholarRule: 'قال ابن المديني: لا يُعتدّ بالحديث حتى يثبت اللقاء.',
    howCalculated:
      'نجمع: تداخل السنوات الزمني + توافق المدينة + ورود الاسم في قائمة مشايخ الشيخ أو تلاميذه، ثم نخصم لفجوة الطبقات والاختلاط.',
    formula:
      'P(لقاء) = base(0.40) + overlap_bonus + city_bonus + known_link_bonus − layer_gap_penalty',
    examples: [
      { e: 'مالك←نافع←ابن عمر', v: 'لقاء موثوق 95%', c: 'ok' },
      { e: 'راوٍ بصري ← شيخ شامي بفجوة 3 طبقات', v: 'لقاء ضعيف 20%', c: 'bad' },
    ],
  },
  {
    id: 'w2',
    icon: '⚖️',
    title: 'جودة الرجال',
    arTitle: 'الجرح والتعديل المركّب',
    scholarRule: 'قال أحمد بن حنبل: لا بد من معرفة الرجال، فإنه أصل هذا العلم.',
    howCalculated:
      'نأخذ متوسطاً مرجّحاً لأقوال النقاد، مع تقديم أحمد وابن معين ويحيى القطان على غيرهم (وزن 1.2–1.3).',
    formula: 'درجة_الراوي = Σ(قول_ناقد × وزن_ناقد) / Σ(أوزان_النقاد)',
    examples: [
      { e: 'ثقة حافظ ثبت', v: '0.97', c: 'ok' },
      { e: 'صدوق يخطئ', v: '0.60', c: 'warn' },
      { e: 'متروك', v: '0.05', c: 'bad' },
    ],
  },
  {
    id: 'w3',
    icon: '🗣️',
    title: 'صيغ الأداء',
    arTitle: 'قوة صيغ التحمّل والأداء',
    scholarRule: 'قال شعبة: «عن» من المدلّس كذبة، ومن غير المدلّس في حكم السماع.',
    howCalculated:
      'لكل صيغة قيمة ثابتة، ثم تُخفَّض إذا كان الراوي مدلّساً بقدر مستوى تدليسه (1→2→3).',
    formula: 'حدثنا=1.0, أخبرنا=0.9, عن(غير مدلّس)=0.85, عن(مدلّس_1)=0.60, عن(مدلّس_3)=0.35',
    examples: [
      { e: 'حدثنا مالك', v: '1.00 — سماع مباشر', c: 'ok' },
      { e: 'الأعمش عن … (مدلّس)', v: '0.45 — يحتاج تصريحاً', c: 'warn' },
    ],
  },
  {
    id: 'w4',
    icon: '📜',
    title: 'سلامة المتن',
    arTitle: 'تحليل المتن وكشف الغرابة',
    scholarRule:
      'قال ابن المبارك: الإسناد من الدين، ولولاه لقال من شاء ما شاء، لكن المتن أيضاً مرآة للصحة.',
    howCalculated:
      'نحلل: الطول (>800 حرف → خصم)، الأرقام الغريبة، نسبة الألفاظ المطوّلة، التكرار المفرط.',
    formula: 'score = 1.0 − خصم_الطول − خصم_الأرقام − خصم_الغرابة',
    examples: [
      { e: 'متن قصير واضح', v: '1.00', c: 'ok' },
      { e: 'متن 1000 حرف به أرقام', v: '0.72', c: 'warn' },
    ],
  },
  {
    id: 'w5',
    icon: '✨',
    title: 'عوامل إضافية',
    arTitle: 'عُلوّ السند والخصائص الإضافية',
    scholarRule: 'الإسناد العالي (أقل وسائط) أفضل لقلة احتمال الخطأ في كل وصلة.',
    howCalculated:
      'نقيس: عُلوّ السند (3 وسائط=1.0, 7=0.7)، المسلسل بالصيغة الواحدة، السلسلة الذهبية.',
    formula: 'extras = (uluw + musalsal_bonus + golden_bonus) / 3',
    examples: [
      { e: 'مالك←نافع←ابن عمر (3 طبقات, مسلسل)', v: '0.97', c: 'ok' },
      { e: 'إسناد نازل 7 طبقات', v: '0.70', c: 'warn' },
    ],
  },
]
