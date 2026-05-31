/**
 * F14 — tests for analyzeVariants (كشف الشذوذ / مخالفة الثقات). Node env.
 * Includes the plan gate: «detects a known شذوذ in the curated golden corpus».
 */
import { describe, it, expect } from 'vitest'
import { Engine, analyzeVariants, NARRATORS_DB, type AnalysisInput } from '../../src/engine'
import { VARIANT_CASES } from '../../src/data/golden/variants'

const engine = new Engine(NARRATORS_DB)

describe('analyzeVariants — basics', () => {
  it('needs ≥2 روايات', () => {
    const r = analyzeVariants(engine, [{ isnad: 'حدثنا مالك عن نافع قال:', matn: 'متن' }])
    expect(r.illal).toHaveLength(0)
    expect(r.notes[0]).toMatch(/روايتين/)
  })

  it('agreement (single cluster) → no شذوذ, treated as متابعة', () => {
    const same: AnalysisInput = {
      isnad: 'حدثنا مالك بن أنس عن نافع عن عبد الله بن عمر قال:',
      matn: 'إنما الأعمال بالنيات وإنما لكل امرئ ما نوى',
    }
    const r = analyzeVariants(engine, [
      same,
      {
        isnad: 'حدثنا عبيد الله بن عمر عن نافع عن عبد الله بن عمر قال:',
        matn: 'إنما الأعمال بالنيات وإنما لكل امرئ ما نوى',
      },
    ])
    expect(r.clusters).toHaveLength(1)
    expect(r.illal).toHaveLength(0)
    expect(r.notes.join(' ')).toMatch(/لا شذوذ|متابعات/)
  })

  it('flags the divergent minority chain as شاذّة', () => {
    const inputs: AnalysisInput[] = [
      {
        isnad: 'حدثنا مالك بن أنس عن نافع عن عبد الله بن عمر قال:',
        matn: 'نهى النبي عن بيع الولاء وعن هبته',
      },
      {
        isnad: 'حدثنا عبيد الله بن عمر عن نافع عن عبد الله بن عمر قال:',
        matn: 'نهى النبي عن بيع الولاء وعن هبته',
      },
      {
        isnad: 'حدثنا سفيان بن عيينة عن الزهري عن أنس قال:',
        matn: 'أمر النبي ببيع الولاء وجعله صدقة جائزة للناس',
      },
    ]
    const r = analyzeVariants(engine, inputs)
    expect(r.clusters.length).toBeGreaterThanOrEqual(2)
    expect(r.illal.length).toBeGreaterThanOrEqual(1)
    expect(['شذوذ', 'مخالفة الثقات']).toContain(r.illal[0]!.type)
    // the محفوظ must be the 2-member عنقود
    expect(r.clusters[r.preservedIndex]!.members.length).toBe(2)
  })
})

describe('analyzeVariants — curated golden corpus (gate)', () => {
  for (const c of VARIANT_CASES) {
    it(`detects شذوذ in «${c.title}»`, () => {
      const r = analyzeVariants(engine, c.chains)
      // Must produce ≥1 شذوذ/مخالفة علة
      expect(r.illal.length).toBeGreaterThanOrEqual(1)
      for (const il of r.illal) {
        expect(['شذوذ', 'مخالفة الثقات']).toContain(il.type)
        expect(il.sev).toBe(3)
      }
      // The محفوظ must NOT be the expected شاذة طريق
      const preserved = r.clusters[r.preservedIndex]!
      expect(preserved.members).not.toContain(c.expectedShadhIndex)
    })
  }
})
