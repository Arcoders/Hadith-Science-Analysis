/**
 * settingsStore — user UI preferences (persisted).
 *
 * For now: the color theme (نهار/ليل · light/dark). Mirrors the persistence
 * pattern of `analysisStore` but with its own key (`sona-settings`) and the
 * shared `resilientStorage`.
 *
 * The theme is reflected onto `<html data-theme="…">`. An inline script in
 * index.html sets the attribute BEFORE first paint (no flash); this store then
 * rehydrates to the same value and keeps the DOM in sync on every change.
 */
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { resilientStorage } from '../shared/storage'

export type Theme = 'light' | 'dark'

const THEME_ATTR = 'data-theme'

function applyTheme(theme: Theme): void {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute(THEME_ATTR, theme)
  }
}

/** First-load theme: prefer the attribute set by the anti-flash script, else the OS preference. */
function initialTheme(): Theme {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.getAttribute(THEME_ATTR)
    if (attr === 'light' || attr === 'dark') return attr
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return 'light'
}

interface SettingsState {
  theme: Theme
  setTheme: (t: Theme) => void
  toggleTheme: () => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      theme: initialTheme(),
      setTheme: (t) => {
        applyTheme(t)
        set({ theme: t })
      },
      toggleTheme: () => get().setTheme(get().theme === 'dark' ? 'light' : 'dark'),
    }),
    {
      name: 'sona-settings',
      storage: createJSONStorage(() => resilientStorage),
      // Re-apply the persisted theme to the DOM after rehydration (covers the
      // case where the stored value differs from the OS preference).
      onRehydrateStorage: () => (state) => {
        if (state) applyTheme(state.theme)
      },
    },
  ),
)

/** Convenience selector. */
export const useTheme = (): Theme => useSettingsStore((s) => s.theme)
