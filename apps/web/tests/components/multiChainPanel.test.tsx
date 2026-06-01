// @vitest-environment jsdom
/**
 * F13 — render test for MultiChainPanel. Requires jsdom (CI with modern Node).
 */
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MultiChainPanel } from '../../src/features/chain/MultiChainPanel'

describe('MultiChainPanel', () => {
  it('disables analyze until 2 chains are entered', () => {
    render(<MultiChainPanel />)
    const btn = screen.getByText('حلّل الطرق')
    expect(btn).toBeDisabled()
    fireEvent.change(screen.getByLabelText('إسناد الطريق 1'), {
      target: { value: 'حدثنا الحارث الأعور عن علي قال:' },
    })
    expect(btn).toBeDisabled()
    fireEvent.change(screen.getByLabelText('إسناد الطريق 2'), {
      target: { value: 'حدثنا وكيع عن سفيان عن منصور قال:' },
    })
    expect(btn).toBeEnabled()
  })

  it('shows a verdict with the base grade after analysis', () => {
    render(<MultiChainPanel />)
    fireEvent.change(screen.getByLabelText('إسناد الطريق 1'), {
      target: { value: 'حدثنا الحارث الأعور عن علي قال:' },
    })
    fireEvent.change(screen.getByLabelText('متن الطريق 1'), {
      target: { value: 'العلم خزائن ومفاتيحها السؤال' },
    })
    fireEvent.change(screen.getByLabelText('إسناد الطريق 2'), {
      target: { value: 'حدثنا وكيع عن سفيان عن منصور عن مجاهد قال:' },
    })
    fireEvent.change(screen.getByLabelText('متن الطريق 2'), {
      target: { value: 'العلم خزائن ومفاتيحها السؤال' },
    })
    fireEvent.click(screen.getByText('حلّل الطرق'))
    expect(screen.getByText('الرتبة الأصلية:')).toBeInTheDocument()
    expect(screen.getByText(/تقوية المتابعات/)).toBeInTheDocument()
  })
})
