/**
 * F7 — weight normalization invariant. `setWeights` must normalize to sum=1
 * regardless of the input scale (the sliders give 0-100). It's the logic that
 * `WeightsSliders` delegates to the engine (the component only shows the raw
 * sum). Test in node environment — does not need DOM.
 */
import { describe, it, expect } from 'vitest'
import { Engine, NARRATORS_DB } from '../../src/engine'

function sum(w: { w1: number; w2: number; w3: number; w4: number; w5: number }): number {
  return w.w1 + w.w2 + w.w3 + w.w4 + w.w5
}

describe('Engine.setWeights normalization', () => {
  it('normalizes slider-scale weights (sum 100) to sum 1', () => {
    const e = new Engine(NARRATORS_DB)
    e.setWeights({ w1: 30, w2: 30, w3: 15, w4: 15, w5: 10 })
    expect(sum(e.getWeights())).toBeCloseTo(1, 10)
  })

  it('normalizes arbitrary sums to 1', () => {
    const e = new Engine(NARRATORS_DB)
    e.setWeights({ w1: 7, w2: 3, w3: 11, w4: 0, w5: 4 })
    const w = e.getWeights()
    expect(sum(w)).toBeCloseTo(1, 10)
    // proportions preserved
    expect(w.w1 / w.w2).toBeCloseTo(7 / 3, 6)
  })

  it('a single non-zero weight normalizes to 1 on that dimension', () => {
    const e = new Engine(NARRATORS_DB)
    e.setWeights({ w1: 0, w2: 0, w3: 0, w4: 100, w5: 0 })
    const w = e.getWeights()
    expect(w.w4).toBeCloseTo(1, 10)
    expect(w.w1 + w.w2 + w.w3 + w.w5).toBeCloseTo(0, 10)
  })

  it('all-zero weights fall back without producing NaN', () => {
    const e = new Engine(NARRATORS_DB)
    e.setWeights({ w1: 0, w2: 0, w3: 0, w4: 0, w5: 0 })
    const w = e.getWeights()
    expect(Number.isNaN(sum(w))).toBe(false)
  })
})
