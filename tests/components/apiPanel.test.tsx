// @vitest-environment jsdom
/**
 * F10 — test de integración de ApiPanel: click تحميل → fetch (MSW) → el hadith
 * se analiza y queda en el analysisStore. Requiere jsdom (CI con Node moderno).
 */
import { describe, it, expect, beforeAll, afterAll, afterEach, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { server } from '../../src/test/msw/server'
import { ApiPanel } from '../../src/features/api/ApiPanel'
import { useAnalysisStore } from '../../src/store/analysisStore'

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

function renderPanel() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <ApiPanel />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('ApiPanel', () => {
  beforeEach(() => {
    useAnalysisStore.setState({ current: null, history: [], isnad: '', matn: '' })
  })

  it('renders the collection select and fetch buttons', () => {
    renderPanel()
    expect(screen.getByLabelText('المجموعة')).toBeInTheDocument()
    expect(screen.getByLabelText('رقم الحديث')).toBeInTheDocument()
    expect(screen.getByText('تحميل')).toBeInTheDocument()
    expect(screen.getByText('عشوائي')).toBeInTheDocument()
  })

  it('fetches a hadith and analyzes it into the store', async () => {
    renderPanel()
    fireEvent.click(screen.getByText('تحميل'))
    await waitFor(
      () => {
        expect(useAnalysisStore.getState().current).not.toBeNull()
      },
      { timeout: 5000 },
    )
    const current = useAnalysisStore.getState().current!
    expect(current.isnad.length).toBeGreaterThan(0)
    // el متن del fixture contiene إنما الأعمال بالنيات
    expect(current.matn).toContain('الْأَعْمَالُ')
  })
})
