/**
 * analysisStore — state of the analysis flow (sidebar ↔ measure tab).
 *
 * Source of truth for:
 *   - manual inputs (isnad/matn)
 *   - weights (0-100 slider scale; the ENGINE normalizes them to sum=1)
 *   - current result (`current`)
 *   - history (`history`) persisted in localStorage
 *
 * The ENGINE is a mutable singleton (its weights sync with the store).
 * For a single user in the browser this is correct; in F8 the Web Workers
 * will instantiate their own Engine.
 *
 * Persistence: only `weights` + `history` (lightweight entries). `current` is
 * ephemeral — on rehydrate it's reconstructed by re-analyzing the latest entry,
 * which avoids serializing full NarratorRecords and keeps restore cheap.
 */
import { create } from 'zustand'
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware'
import {
  ENGINE,
  analyzeHadith,
  recomputeWithWeights,
  GOLDEN_ISNAD,
  GOLDEN_MATN,
  type AnalysisResult,
  type HadithGrade,
  type Weights,
} from '../engine'

export interface HistoryEntry {
  id: string
  isnad: string
  matn: string
  score: number
  classify: HadithGrade
  at: number
}

const DEFAULT_SLIDER_WEIGHTS: Weights = { w1: 30, w2: 30, w3: 15, w4: 15, w5: 10 }
const HISTORY_CAP = 500

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/**
 * Resilient storage: delegates to `globalThis.localStorage` on EVERY call (does
 * not cache availability). This makes it SSR-safe and robust to environments
 * where localStorage appears after the store is created (e.g. tests). If there
 * is no storage, the operations are silent no-ops instead of throwing.
 */
const resilientStorage: StateStorage = {
  getItem: (name) => {
    try {
      return globalThis.localStorage?.getItem(name) ?? null
    } catch {
      return null
    }
  },
  setItem: (name, value) => {
    try {
      globalThis.localStorage?.setItem(name, value)
    } catch {
      /* storage full or unavailable — ignore */
    }
  },
  removeItem: (name) => {
    try {
      globalThis.localStorage?.removeItem(name)
    } catch {
      /* noop */
    }
  },
}

interface AnalysisState {
  isnad: string
  matn: string
  weights: Weights
  current: AnalysisResult | null
  history: HistoryEntry[]

  setIsnad: (v: string) => void
  setMatn: (v: string) => void
  setWeights: (w: Weights) => void
  /** Analyzes the current inputs, sets it as `current` and pushes it onto history. */
  analyze: () => AnalysisResult | null
  /** Sets isnad+matn and analyzes in one step (API flow). */
  analyzeText: (isnad: string, matn: string) => AnalysisResult | null
  /** Fills the inputs with the السلسلة الذهبية (does not analyze). */
  fillGolden: () => void
  /** Re-analyzes a history entry and sets it as current. */
  loadFromHistory: (id: string) => void
  removeFromHistory: (id: string) => void
  clearAll: () => void
}

export const useAnalysisStore = create<AnalysisState>()(
  persist(
    (set, get) => ({
      isnad: '',
      matn: '',
      weights: DEFAULT_SLIDER_WEIGHTS,
      current: null,
      history: [],

      setIsnad: (v) => set({ isnad: v }),
      setMatn: (v) => set({ matn: v }),

      setWeights: (w) => {
        ENGINE.setWeights(w)
        const { current } = get()
        set({
          weights: w,
          current: current ? recomputeWithWeights(ENGINE, current) : null,
        })
      },

      analyze: () => {
        const { isnad, matn } = get()
        const trimmed = isnad.trim()
        if (!trimmed) return null
        ENGINE.setWeights(get().weights)
        const result = analyzeHadith(ENGINE, { isnad: trimmed, matn: matn.trim() })
        const entry: HistoryEntry = {
          id: makeId(),
          isnad: result.isnad,
          matn: result.matn,
          score: result.score,
          classify: result.classify,
          at: Date.now(),
        }
        set((s) => ({
          current: result,
          history: [entry, ...s.history].slice(0, HISTORY_CAP),
        }))
        return result
      },

      analyzeText: (isnad, matn) => {
        set({ isnad, matn })
        return get().analyze()
      },

      fillGolden: () => set({ isnad: GOLDEN_ISNAD, matn: GOLDEN_MATN }),

      loadFromHistory: (id) => {
        const entry = get().history.find((h) => h.id === id)
        if (!entry) return
        ENGINE.setWeights(get().weights)
        const result = analyzeHadith(ENGINE, { isnad: entry.isnad, matn: entry.matn })
        set({ isnad: entry.isnad, matn: entry.matn, current: result })
      },

      removeFromHistory: (id) => set((s) => ({ history: s.history.filter((h) => h.id !== id) })),

      clearAll: () => set({ current: null, history: [] }),
    }),
    {
      name: 'sona-analysis',
      storage: createJSONStorage(() => resilientStorage),
      partialize: (s) => ({ weights: s.weights, history: s.history }),
      onRehydrateStorage: () => (state) => {
        if (!state) return
        // Sync the engine with the persisted weights and reconstruct `current`
        // by re-analyzing the most recent entry (restore after reload).
        ENGINE.setWeights(state.weights)
        const last = state.history[0]
        if (last) {
          state.current = analyzeHadith(ENGINE, { isnad: last.isnad, matn: last.matn })
        }
      },
    },
  ),
)
