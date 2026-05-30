/**
 * Validación de schema del golden dataset. Es el ÚNICO gate de F3 (hard fail
 * en CI). La medición de precisión vs el engine es no-gating en F3 — vive en
 * scripts/golden-baseline/run.mts y emite CALIBRATION.md. F5 promueve la
 * precisión a gate después de calibrar.
 */
import { describe, it, expect } from 'vitest'
import { GOLDEN_DATASET } from '@/data/golden'

const VALID_GRADES = ['صحيح', 'حسن', 'حسن لغيره', 'ضعيف', 'ضعيف جداً', 'موضوع']
const VALID_CATEGORIES = ['real', 'diagnostic', 'diagnostic-edge']
const VALID_CONFIDENCE = ['high', 'synthetic', 'synthetic-review-needed']

describe('golden dataset schema', () => {
  it('loads at least 20 cases', () => {
    expect(GOLDEN_DATASET.length).toBeGreaterThanOrEqual(20)
  })

  it('all ids are unique', () => {
    const ids = GOLDEN_DATASET.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  describe.each(GOLDEN_DATASET)('$id', (c) => {
    it('id is non-empty kebab-case', () => {
      expect(c.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)+$/)
    })
    it('category is valid', () => {
      expect(VALID_CATEGORIES).toContain(c.category)
    })
    it('confidence is valid', () => {
      expect(VALID_CONFIDENCE).toContain(c.confidence)
    })
    it('expectedGrade is a valid HadithGrade', () => {
      expect(VALID_GRADES).toContain(c.expectedGrade)
    })
    it('expectedScoreRange is a [min, max] tuple in [0, 100]', () => {
      expect(c.expectedScoreRange).toHaveLength(2)
      const [min, max] = c.expectedScoreRange
      expect(min).toBeGreaterThanOrEqual(0)
      expect(max).toBeLessThanOrEqual(100)
      expect(min).toBeLessThanOrEqual(max)
    })
    it('expectedIllal is an array of strings', () => {
      expect(Array.isArray(c.expectedIllal)).toBe(true)
      for (const x of c.expectedIllal) expect(typeof x).toBe('string')
    })
    it('real cases must cite a reference', () => {
      if (c.category === 'real') {
        expect(c.reference, `${c.id} is 'real' but missing reference`).toBeTruthy()
      }
    })
    it('notes is non-empty', () => {
      expect(c.notes.trim().length).toBeGreaterThan(0)
    })
  })

  it('category distribution is informative', () => {
    const byCategory = GOLDEN_DATASET.reduce<Record<string, number>>((acc, c) => {
      acc[c.category] = (acc[c.category] ?? 0) + 1
      return acc
    }, {})
    expect(byCategory['real']).toBeGreaterThanOrEqual(2)
    expect(
      (byCategory['diagnostic'] ?? 0) + (byCategory['diagnostic-edge'] ?? 0),
    ).toBeGreaterThanOrEqual(10)
  })
})
