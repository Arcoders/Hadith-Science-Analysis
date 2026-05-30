/**
 * uiStore — estado de UI efímero compartido entre componentes desacoplados.
 * Por ahora: el modal del راوي. Cualquier vista (tabla de وصلات, mخطط السند,
 * بطاقات الرواة, búsqueda) llama `openNarrator(n)`; el modal se renderiza una
 * sola vez en el Layout y lee de aquí. Reemplaza el `window.UI.showNarratorModal`
 * global del JS original con estado tipado.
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
