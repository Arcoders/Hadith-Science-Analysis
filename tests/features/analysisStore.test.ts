/**
 * F7 — tests del analysisStore (Zustand + persist).
 * El shim de localStorage debe importarse PRIMERO.
 */
import './_localStorageShim'
import { describe, it, expect, beforeEach } from 'vitest'
import { useAnalysisStore } from '../../src/store/analysisStore'
import { GOLDEN_ISNAD, GOLDEN_MATN } from '../../src/engine'

function reset() {
  localStorage.clear()
  useAnalysisStore.setState({
    isnad: '',
    matn: '',
    weights: { w1: 30, w2: 30, w3: 15, w4: 15, w5: 10 },
    current: null,
    history: [],
  })
}

describe('analysisStore', () => {
  beforeEach(reset)

  it('analyze() with empty isnad is a no-op', () => {
    const r = useAnalysisStore.getState().analyze()
    expect(r).toBeNull()
    expect(useAnalysisStore.getState().current).toBeNull()
    expect(useAnalysisStore.getState().history).toHaveLength(0)
  })

  it('analyze() sets current and pushes a history entry', () => {
    const s = useAnalysisStore.getState()
    s.setIsnad(GOLDEN_ISNAD)
    s.setMatn(GOLDEN_MATN)
    const r = s.analyze()
    expect(r).not.toBeNull()
    const after = useAnalysisStore.getState()
    expect(after.current?.isnad).toBe(GOLDEN_ISNAD)
    expect(after.history).toHaveLength(1)
    expect(after.history[0]!.score).toBe(r!.score)
    expect(after.history[0]!.classify).toBe(r!.classify)
  })

  it('fillGolden() populates inputs without analyzing', () => {
    useAnalysisStore.getState().fillGolden()
    const s = useAnalysisStore.getState()
    expect(s.isnad).toBe(GOLDEN_ISNAD)
    expect(s.matn).toBe(GOLDEN_MATN)
    expect(s.current).toBeNull()
  })

  it('setWeights() recomputes the active analysis using cached links', () => {
    const s = useAnalysisStore.getState()
    s.setIsnad(GOLDEN_ISNAD)
    s.setMatn(GOLDEN_MATN)
    s.analyze()
    const before = useAnalysisStore.getState().current!
    // Skew everything to matn
    useAnalysisStore.getState().setWeights({ w1: 0, w2: 0, w3: 0, w4: 100, w5: 0 })
    const after = useAnalysisStore.getState().current!
    expect(after.links).toBe(before.links) // no re-match
    expect(after.score).toBe(Math.round(100 * before.breakdown.mScore))
  })

  it('loadFromHistory() reconstructs current from an entry', () => {
    const s = useAnalysisStore.getState()
    s.setIsnad(GOLDEN_ISNAD)
    s.analyze()
    const id = useAnalysisStore.getState().history[0]!.id
    // wipe current but keep history
    useAnalysisStore.setState({ current: null, isnad: '', matn: '' })
    useAnalysisStore.getState().loadFromHistory(id)
    const after = useAnalysisStore.getState()
    expect(after.current?.isnad).toBe(GOLDEN_ISNAD)
    expect(after.isnad).toBe(GOLDEN_ISNAD)
  })

  it('clearAll() empties current and history', () => {
    const s = useAnalysisStore.getState()
    s.setIsnad(GOLDEN_ISNAD)
    s.analyze()
    useAnalysisStore.getState().clearAll()
    expect(useAnalysisStore.getState().current).toBeNull()
    expect(useAnalysisStore.getState().history).toHaveLength(0)
  })

  it('persists history + weights to localStorage (partialize)', () => {
    const s = useAnalysisStore.getState()
    s.setIsnad(GOLDEN_ISNAD)
    s.analyze()
    const raw = localStorage.getItem('sona-analysis')
    expect(raw).toBeTruthy()
    const parsed = JSON.parse(raw!) as {
      state: { history: unknown[]; weights?: unknown; current?: unknown }
    }
    expect(parsed.state.history).toHaveLength(1)
    expect(parsed.state.weights).toBeDefined()
    // current must NOT be persisted
    expect(parsed.state.current).toBeUndefined()
  })

  it('rehydrate() restores current by re-analyzing the latest entry', () => {
    // Seed localStorage with a saved history (simulating a previous session)
    const saved = {
      state: {
        weights: { w1: 30, w2: 30, w3: 15, w4: 15, w5: 10 },
        history: [
          {
            id: 'seed-1',
            isnad: GOLDEN_ISNAD,
            matn: GOLDEN_MATN,
            score: 99,
            classify: 'صحيح',
            at: 1,
          },
        ],
      },
      version: 0,
    }
    localStorage.setItem('sona-analysis', JSON.stringify(saved))
    // Trigger rehydration
    void useAnalysisStore.persist.rehydrate()
    const after = useAnalysisStore.getState()
    expect(after.history).toHaveLength(1)
    expect(after.current).not.toBeNull()
    expect(after.current?.isnad).toBe(GOLDEN_ISNAD)
  })
})
