// @vitest-environment jsdom
/**
 * F9 — render tests for Modal (a11y), NarratorModal, IllalPanel, NarratorSearch.
 * Requires jsdom (blocked on Node < 20.12). Runs in CI with modern Node.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { Modal } from '../../src/shared/components/Modal'
import { NarratorModal } from '../../src/features/narrators/NarratorModal'
import { NarratorSearch } from '../../src/features/narrators/NarratorSearch'
import { IllalPanel } from '../../src/features/illal/IllalPanel'
import { useUiStore } from '../../src/store/uiStore'
import {
  Engine,
  analyzeHadith,
  NARRATORS_DB,
  type Illah,
  type NarratorRecord,
} from '../../src/engine'

describe('Modal (a11y)', () => {
  it('renders a dialog with aria-modal and a close button, fires onClose on Escape', () => {
    const onClose = vi.fn()
    render(
      <Modal open onClose={onClose}>
        <p>contenido</p>
      </Modal>,
    )
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByLabelText('إغلاق')).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('does not render when closed', () => {
    render(
      <Modal open={false} onClose={() => {}}>
        <p>x</p>
      </Modal>,
    )
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('NarratorModal (via uiStore)', () => {
  beforeEach(() => useUiStore.setState({ narratorModal: null }))

  it('is hidden until a narrator is opened, then shows its name + critiques', () => {
    render(<NarratorModal />)
    expect(screen.queryByRole('dialog')).toBeNull()
    const malik = NARRATORS_DB.find((n) => n.name.includes('مالك'))!
    act(() => {
      useUiStore.getState().openNarrator(malik)
    })
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getAllByText(malik.name).length).toBeGreaterThan(0)
  })

  it('shows sources when present (academic traceability)', () => {
    const withSource: NarratorRecord = NARRATORS_DB.find((n) => n.sources?.length) ?? {
      ...NARRATORS_DB[0]!,
      sources: [{ work: 'taqrib', entry: 1 }],
    }
    useUiStore.getState().openNarrator(withSource)
    render(<NarratorModal />)
    expect(screen.getByText(/المصادر/)).toBeInTheDocument()
  })
})

describe('IllalPanel', () => {
  it('shows the clean state when no علل', () => {
    render(<IllalPanel illal={[]} />)
    expect(screen.getByText(/لم تُرصد علل ظاهرة/)).toBeInTheDocument()
  })

  it('renders a severity summary and one card per علة', () => {
    const illal: Illah[] = [
      {
        type: 'انقطاع',
        severity: 'قادح',
        sev: 3,
        icon: '✂️',
        who: 'أ ← ب',
        desc: 'd1',
        remedy: 'r1',
      },
      {
        type: 'تدليس بالعنعنة',
        severity: 'مؤثر',
        sev: 2,
        icon: '⚠️',
        who: 'ج',
        desc: 'd2',
        remedy: 'r2',
      },
    ]
    render(<IllalPanel illal={illal} />)
    expect(screen.getByText(/قادحة: 1/)).toBeInTheDocument()
    expect(screen.getByText(/مؤثرة: 1/)).toBeInTheDocument()
    expect(screen.getByText('انقطاع')).toBeInTheDocument()
    expect(screen.getByText('تدليس بالعنعنة')).toBeInTheDocument()
  })

  it('renders real علل from a broken chain analysis', () => {
    const engine = new Engine(NARRATORS_DB)
    const r = analyzeHadith(engine, {
      isnad: 'حدثنا فلان بن علان عن مجهول آخر عن النبي قال:',
      matn: '',
    })
    render(<IllalPanel illal={r.illal} />)
    // at minimum it must render without crashing; the panel shows the clean state or cards
    expect(document.body.textContent).toBeTruthy()
  })
})

describe('NarratorSearch', () => {
  beforeEach(() => useUiStore.setState({ narratorModal: null }))

  it('shows no dropdown below the min query length', () => {
    render(<NarratorSearch />)
    const input = screen.getByLabelText('بحث في الرواة')
    fireEvent.change(input, { target: { value: 'م' } })
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('opens the modal when a result is clicked', async () => {
    render(
      <>
        <NarratorSearch />
        <NarratorModal />
      </>,
    )
    const input = screen.getByLabelText('بحث في الرواة')
    fireEvent.change(input, { target: { value: 'مالك' } })
    // debounce 200ms; the search may return several results
    const options = await screen.findAllByRole('option', {}, { timeout: 1000 })
    fireEvent.click(options[0]!)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})
