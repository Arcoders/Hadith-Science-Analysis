/**
 * analysisStore — estado del flujo de análisis (sidebar ↔ measure tab).
 *
 * Fuente de verdad de:
 *   - inputs manuales (isnad/matn)
 *   - weights (escala slider 0-100; el ENGINE los normaliza a suma=1)
 *   - resultado actual (`current`)
 *   - historial (`history`) persistido en localStorage
 *
 * El ENGINE es un singleton mutable (sus weights se sincronizan con el store).
 * Para un único usuario en el browser esto es correcto; en F8 los Web Workers
 * instanciarán su propio Engine.
 *
 * Persistencia: solo `weights` + `history` (entradas ligeras). `current` es
 * efímero — al rehidratar se reconstruye re-analizando la última entrada, lo
 * que evita serializar NarratorRecords completos y mantiene el restore barato.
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
 * Storage resiliente: delega a `globalThis.localStorage` en CADA llamada (no
 * cachea disponibilidad). Esto lo hace SSR-safe y robusto a entornos donde el
 * localStorage aparece después de la creación del store (e.g. tests). Si no hay
 * storage, las operaciones son no-ops silenciosos en vez de romper.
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
      /* storage lleno o indisponible — ignorar */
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
  /** Analiza los inputs actuales, lo fija como `current` y lo apila en history. */
  analyze: () => AnalysisResult | null
  /** Setea isnad+matn y analiza en un paso (flujo del API). */
  analyzeText: (isnad: string, matn: string) => AnalysisResult | null
  /** Rellena los inputs con la السلسلة الذهبية (no analiza). */
  fillGolden: () => void
  /** Re-analiza una entrada del historial y la fija como current. */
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
        // Sincroniza el engine con los pesos persistidos y reconstruye `current`
        // re-analizando la entrada más reciente (restore tras reload).
        ENGINE.setWeights(state.weights)
        const last = state.history[0]
        if (last) {
          state.current = analyzeHadith(ENGINE, { isnad: last.isnad, matn: last.matn })
        }
      },
    },
  ),
)
