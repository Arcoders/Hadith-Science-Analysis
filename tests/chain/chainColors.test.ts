/**
 * F8 — tests de los helpers puros de visualización (color + derivación de nodos).
 * Estos encapsulan la lógica de geometría/paleta que los componentes SVG usan.
 * Entorno node.
 */
import { describe, it, expect } from 'vitest'
import { gradeColor, verbColor, chainNodes } from '../../src/features/chain/chainColors'
import { Engine, analyzeHadith, NARRATORS_DB, GOLDEN_ISNAD, GOLDEN_MATN } from '../../src/engine'

describe('gradeColor', () => {
  it('maps grade bands to the exact legacy palette', () => {
    expect(gradeColor(0.95)).toEqual({ stroke: '#3ddc97', bg: '#0b2218', text: '#3ddc97' })
    expect(gradeColor(0.8)).toEqual({ stroke: '#7ed9a8', bg: '#0f2720', text: '#7ed9a8' })
    expect(gradeColor(0.65)).toEqual({ stroke: '#ffb703', bg: '#2b1e00', text: '#ffb703' })
    expect(gradeColor(0.45)).toEqual({ stroke: '#ff8c42', bg: '#271500', text: '#ff8c42' })
    expect(gradeColor(0.1)).toEqual({ stroke: '#ef476f', bg: '#250a14', text: '#ef476f' })
  })

  it('uses correct boundary thresholds (≥)', () => {
    expect(gradeColor(0.9).stroke).toBe('#3ddc97')
    expect(gradeColor(0.8999).stroke).toBe('#7ed9a8')
    expect(gradeColor(0.75).stroke).toBe('#7ed9a8')
    expect(gradeColor(0.7499).stroke).toBe('#ffb703')
    expect(gradeColor(0.4).stroke).toBe('#ff8c42')
    expect(gradeColor(0.3999).stroke).toBe('#ef476f')
  })
})

describe('verbColor', () => {
  it('flags تدليس in red regardless of verb', () => {
    expect(verbColor('حدثنا', true)).toBe('#ef476f')
    expect(verbColor('سمعت', true)).toBe('#ef476f')
  })
  it('greens سماع verbs', () => {
    expect(verbColor('حدثنا', false)).toBe('#3ddc97')
    expect(verbColor('حدثني', false)).toBe('#3ddc97')
    expect(verbColor('سمعت', false)).toBe('#3ddc97')
  })
  it('blues إخبار verbs', () => {
    expect(verbColor('أخبرنا', false)).toBe('#6aa0ff')
    expect(verbColor('أنبأني', false)).toBe('#6aa0ff')
  })
  it('yellows عن / default', () => {
    expect(verbColor('عن', false)).toBe('#ffb703')
    expect(verbColor(undefined, false)).toBe('#ffb703')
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
