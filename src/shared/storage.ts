/**
 * Resilient localStorage adapter for Zustand `persist`.
 *
 * Delegates to `globalThis.localStorage` on EVERY call (does not cache
 * availability): SSR-safe and robust to environments where localStorage
 * appears after a store is created (e.g. tests). When there is no storage the
 * operations are silent no-ops instead of throwing.
 *
 * Shared by `analysisStore` (key `sona-analysis`) and `settingsStore`
 * (key `sona-settings`).
 */
import type { StateStorage } from 'zustand/middleware'

export const resilientStorage: StateStorage = {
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
