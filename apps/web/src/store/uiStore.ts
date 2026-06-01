/**
 * uiStore — ephemeral UI state shared across decoupled components.
 * For now: the راوي modal. Any view (وصلات table, مخطط السند,
 * بطاقات الرواة, search) calls `openNarrator(n)`; the modal is rendered once
 * in the Layout and reads from here. Replaces the original JS global
 * `window.UI.showNarratorModal` with typed state.
 */
import { create } from 'zustand'
import type { NarratorRecord } from '../engine'

interface UiState {
  narratorModal: NarratorRecord | null
  openNarrator: (n: NarratorRecord) => void
  closeNarrator: () => void
}

export const useUiStore = create<UiState>((set) => ({
  narratorModal: null,
  openNarrator: (n) => set({ narratorModal: n }),
  closeNarrator: () => set({ narratorModal: null }),
}))
