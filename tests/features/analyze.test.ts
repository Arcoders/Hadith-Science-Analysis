/**
 * F7 — tests for the orchestration helper analyzeHadith + recomputeWithWeights.
 * Node environment (does not need DOM). Uses the production ENGINE.
 */
import { describe, it, expect, beforeEach } from 'vitest'
import {
  Engine,
  analyzeHadith,
  recomputeWithWeights,
  NARRATORS_DB,
  DEFAULT_PROFILE,
  GOLDEN_ISNAD,
  GOLDEN_MATN,
} from '../../src/engine'

describe('analyzeHadith', () => {
  let engine: Engine
  beforeEach(() => {
    engine = new Engine(NARRATORS_DB, DEFAULT_PROFILE)
  })

  it('produces a full AnalysisResult for the golden isnad', () => {
    const r = analyzeHadith(engine, { isnad: GOLDEN_ISNAD, matn: GOLDEN_MATN })
    expect(r.isnad).toBe(GOLDEN_ISNAD)
    expect(r.matn).toBe(GOLDEN_MATN)
    expect(r.links.length).toBeGreaterThan(0)
    expect(r.score).toBeGreaterThan(0)
    expect(r.score).toBeLessThanOrEqual(100)
    expect(['صحيح', 'حسن', 'حسن لغيره', 'ضعيف', 'ضعيف جداً', 'موضوع']).toContain(r.classify)
    expect(r.parsed.links.length).toBe(r.links.length)
  })

  it('matches the individual engine calls (no orchestration drift)', () => {
    const r = analyzeHadith(engine, { isnad: GOLDEN_ISNAD, matn: GOLDEN_MATN })
    // Re-derive manually
    const score = engine.overall(r.links, GOLDEN_MATN)
    const bd = engine.breakdown(r.links, GOLDEN_MATN)
    const classify = engine.classifyHadith(score, bd)
    expect(r.score).toBe(score)
    expect(r.classify).toBe(classify)
    expect(r.breakdown).toEqual(bd)
  })

  it('empty isnad yields موضوع with the no-links default score (20)', () => {
    // No links, breakdown = {meet:0,rijal:0,isnad:0,mScore:0.8,extras:0.8}.
    // With DEFAULT_WEIGHTS: overall = 0.15*0.8 + 0.1*0.8 = 0.20 → 20 < daifJiddan(25)
    // → موضوع. Matches the diag-empty-isnad baseline.
    const r = analyzeHadith(engine, { isnad: '', matn: '' })
    expect(r.links.length).toBe(0)
    expect(r.score).toBe(20)
    expect(r.classify).toBe('موضوع')
  })

  it('recomputeWithWeights reuses links and reflects new weights', () => {
    const base = analyzeHadith(engine, { isnad: GOLDEN_ISNAD, matn: GOLDEN_MATN })
    // Skew all weight to matn (w4) — score should move toward mScore band.
    engine.setWeights({ w1: 0, w2: 0, w3: 0, w4: 1, w5: 0 })
    const re = recomputeWithWeights(engine, base)
    // links are the SAME object refs (no re-match)
    expect(re.links).toBe(base.links)
    // score equals 100*mScore rounded (only w4 active)
    expect(re.score).toBe(Math.round(100 * base.breakdown.mScore))
  })
})
