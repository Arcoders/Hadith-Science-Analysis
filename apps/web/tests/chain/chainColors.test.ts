/**
 * Tests for the pure visualization helpers (color + node derivation).
 *
 * The palette was intentionally redesigned (theme «التحقيق»): colors are now
 * themeable CSS-var references instead of fixed hex. These tests still pin the
 * grade BANDS and verb mapping — the logic that matters — only the values are
 * the new tokens. Node environment.
 */
import { describe, it, expect } from 'vitest'
import { gradeColor, verbColor, meetColor, chainNodes } from '../../src/features/chain/chainColors'
import { Engine, analyzeHadith, NARRATORS_DB, GOLDEN_ISNAD, GOLDEN_MATN } from '../../src/engine'

const MID_LOW = 'color-mix(in srgb, var(--grade-daif) 50%, var(--grade-mawdu))'

describe('gradeColor', () => {
  it('maps grade bands to themeable tokens', () => {
    expect(gradeColor(0.95)).toEqual({
      stroke: 'var(--grade-sahih)',
      bg: 'color-mix(in srgb, var(--grade-sahih) 14%, var(--paper-raised))',
      text: 'var(--grade-sahih)',
    })
    expect(gradeColor(0.8).stroke).toBe('var(--grade-hasan)')
    expect(gradeColor(0.65).stroke).toBe('var(--grade-daif)')
    expect(gradeColor(0.45).stroke).toBe(MID_LOW)
    expect(gradeColor(0.1).stroke).toBe('var(--grade-mawdu)')
  })

  it('uses correct boundary thresholds (≥)', () => {
    expect(gradeColor(0.9).stroke).toBe('var(--grade-sahih)')
    expect(gradeColor(0.8999).stroke).toBe('var(--grade-hasan)')
    expect(gradeColor(0.75).stroke).toBe('var(--grade-hasan)')
    expect(gradeColor(0.7499).stroke).toBe('var(--grade-daif)')
    expect(gradeColor(0.6).stroke).toBe('var(--grade-daif)')
    expect(gradeColor(0.5999).stroke).toBe(MID_LOW)
    expect(gradeColor(0.4).stroke).toBe(MID_LOW)
    expect(gradeColor(0.3999).stroke).toBe('var(--grade-mawdu)')
  })
})

describe('verbColor', () => {
  it('flags تدليس regardless of verb', () => {
    expect(verbColor('حدثنا', true)).toBe('var(--grade-mawdu)')
    expect(verbColor('سمعت', true)).toBe('var(--grade-mawdu)')
  })
  it('greens سماع verbs', () => {
    expect(verbColor('حدثنا', false)).toBe('var(--grade-sahih)')
    expect(verbColor('حدثني', false)).toBe('var(--grade-sahih)')
    expect(verbColor('سمعت', false)).toBe('var(--grade-sahih)')
  })
  it('teals إخبار verbs', () => {
    expect(verbColor('أخبرنا', false)).toBe('var(--accent-2)')
    expect(verbColor('أنبأني', false)).toBe('var(--accent-2)')
  })
  it('ambers عن / default', () => {
    expect(verbColor('عن', false)).toBe('var(--grade-daif)')
    expect(verbColor(undefined, false)).toBe('var(--grade-daif)')
  })
})

describe('meetColor', () => {
  it('maps meet status to grade tokens', () => {
    expect(meetColor('ok')).toBe('var(--grade-sahih)')
    expect(meetColor('warn')).toBe('var(--grade-daif)')
    expect(meetColor('bad')).toBe('var(--grade-mawdu)')
    expect(meetColor(undefined)).toBe('var(--grade-mawdu)')
  })
})

describe('chainNodes', () => {
  it('returns [] for no links', () => {
    expect(chainNodes([])).toEqual([])
  })

  it('derives student[0] + all teachers (links.length + 1 nodes)', () => {
    const engine = new Engine(NARRATORS_DB)
    const { links } = analyzeHadith(engine, { isnad: GOLDEN_ISNAD, matn: GOLDEN_MATN })
    const nodes = chainNodes(links)
    expect(nodes.length).toBe(links.length + 1)
    expect(nodes[0]).toBe(links[0]!.student)
    expect(nodes[nodes.length - 1]).toBe(links[links.length - 1]!.teacher)
  })
})
