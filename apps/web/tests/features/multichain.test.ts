/**
 * F13 — tests for analyzeMultiChain (المتابعات/الشواهد) + matnJaccard. Node env.
 */
import { describe, it, expect } from 'vitest'
import {
  Engine,
  analyzeMultiChain,
  matnJaccard,
  NARRATORS_DB,
  type AnalysisInput,
} from '../../src/engine'

const engine = new Engine(NARRATORS_DB)

describe('matnJaccard', () => {
  it('is 1 for identical matn (ignoring tashkeel)', () => {
    expect(matnJaccard('إنما الأعمال بالنيات', 'إنما الأعمال بالنيات')).toBeCloseTo(1, 5)
  })
  it('is 0 for disjoint matn', () => {
    expect(matnJaccard('الصلاة عماد الدين', 'الزكاة طهرة للمال')).toBe(0)
  })
  it('is between 0 and 1 for partial overlap', () => {
    const j = matnJaccard('إنما الأعمال بالنيات والإخلاص', 'إنما الأعمال بالنيات فقط')
    expect(j).toBeGreaterThan(0)
    expect(j).toBeLessThan(1)
  })
})

describe('analyzeMultiChain', () => {
  it('handles empty input gracefully', () => {
    const r = analyzeMultiChain(engine, [])
    expect(r.primaryIndex).toBe(-1)
    expect(r.finalGrade).toBe('موضوع')
  })

  it('elevates a ضعيف primary when an independent متابعة has near-identical matn', () => {
    // Two طرق with distinct (independent) narrators and نفس المتن.
    const inputs: AnalysisInput[] = [
      {
        isnad: 'حدثنا الحارث الأعور عن علي قال:',
        matn: 'العلم خزائن ومفاتيحها السؤال فاسألوا',
      },
      {
        isnad: 'حدثنا وكيع عن سفيان عن منصور عن مجاهد قال:',
        matn: 'العلم خزائن ومفاتيحها السؤال فاسألوا',
      },
    ]
    const r = analyzeMultiChain(engine, inputs)
    expect(r.chains).toHaveLength(2)
    // if the base is ضعيف, it must elevate; if already ≥حسن, it doesn't degrade.
    if (r.baseGrade === 'ضعيف') {
      expect(r.elevated).toBe(true)
      expect(r.finalGrade).toBe('حسن لغيره')
      expect(r.corroborationBonus).toBeGreaterThanOrEqual(0.05)
    }
    // at least one independent corroborator counted
    expect(r.corroborators.some((c) => c.counts)).toBe(true)
  })

  it('does NOT elevate when the second chain has unrelated matn', () => {
    const inputs: AnalysisInput[] = [
      { isnad: 'حدثنا الحارث الأعور عن علي قال:', matn: 'العلم خزائن ومفاتيحها السؤال' },
      { isnad: 'حدثنا وكيع عن سفيان عن منصور قال:', matn: 'الصلاة خير موضوع فمن شاء' },
    ]
    const r = analyzeMultiChain(engine, inputs)
    expect(r.corroborators.every((c) => c.kind === 'غير متعلق' || !c.counts)).toBe(true)
    expect(r.elevated).toBe(false)
  })

  it('does not count a duplicate chain (no independence)', () => {
    const same: AnalysisInput = {
      isnad: 'حدثنا الحارث الأعور عن علي قال:',
      matn: 'العلم خزائن ومفاتيحها السؤال',
    }
    const r = analyzeMultiChain(engine, [same, { ...same }])
    // misma cadena exacta → independence 0 → no cuenta
    const counted = r.corroborators.filter((c) => c.counts)
    expect(counted).toHaveLength(0)
    expect(r.elevated).toBe(false)
  })

  it('caps corroborationBonus at 0.15', () => {
    const base: AnalysisInput = {
      isnad: 'حدثنا الحارث الأعور عن علي قال:',
      matn: 'العلم خزائن ومفاتيحها السؤال فاسألوا أهل الذكر',
    }
    const inputs: AnalysisInput[] = [
      base,
      { isnad: 'حدثنا وكيع عن الأعمش عن أبي وائل قال:', matn: base.matn },
      { isnad: 'حدثنا مالك عن نافع عن ابن عمر قال:', matn: base.matn },
    ]
    const r = analyzeMultiChain(engine, inputs)
    expect(r.corroborationBonus).toBeLessThanOrEqual(0.15)
  })
})
