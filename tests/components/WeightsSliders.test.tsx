// @vitest-environment jsdom
/**
 * F7 — component test for WeightsSliders.
 *
 * ENVIRONMENT NOTE: requires jsdom. On Node < 20.12 jsdom does not load
 * (ERR_REQUIRE_ESM in html-encoding-sniffer). This file lives in
 * tests/components/ and is EXCLUDED from the local gate until the environment
 * moves to Node 20.19/22 LTS. It is valid and correct for CI with modern Node.
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { WeightsSliders } from '../../src/features/measure/WeightsSliders'
import { useAnalysisStore } from '../../src/store/analysisStore'
import { ENGINE } from '../../src/engine'

describe('WeightsSliders', () => {
  beforeEach(() => {
    useAnalysisStore.setState({
      weights: { w1: 30, w2: 30, w3: 15, w4: 15, w5: 10 },
      current: null,
    })
  })

  it('renders 5 sliders and the raw sum', () => {
    render(<WeightsSliders />)
    expect(screen.getByLabelText(/اتصال اللقاء/)).toBeInTheDocument()
    expect(screen.getByLabelText(/جودة الرجال/)).toBeInTheDocument()
    expect(screen.getByLabelText(/سلامة الصيغ/)).toBeInTheDocument()
    expect(screen.getByLabelText(/سلامة المتن/)).toBeInTheDocument()
    expect(screen.getByLabelText(/عوامل إضافية/)).toBeInTheDocument()
    // 30+30+15+15+10 = 100
    expect(screen.getByTestId('weights-sum')).toHaveTextContent('100%')
  })

  it('moving a slider updates the store and the raw sum display', () => {
    render(<WeightsSliders />)
    const meet = screen.getByLabelText(/اتصال اللقاء/)
    fireEvent.change(meet, { target: { value: '50' } })
    // store updated (raw slider scale)
    expect(useAnalysisStore.getState().weights.w1).toBe(50)
    // sum display now 120
    expect(screen.getByTestId('weights-sum')).toHaveTextContent('120%')
  })

  it('store sync normalizes weights into the ENGINE (sum=1)', () => {
    render(<WeightsSliders />)
    fireEvent.change(screen.getByLabelText(/اتصال اللقاء/), { target: { value: '40' } })
    const w = ENGINE.getWeights()
    const s = w.w1 + w.w2 + w.w3 + w.w4 + w.w5
    expect(s).toBeCloseTo(1, 10)
  })
})
