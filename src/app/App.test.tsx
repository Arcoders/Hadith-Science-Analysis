import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { App } from './App'

describe('App shell', () => {
  it('renders Arabic title in the sidebar', () => {
    render(<App />)
    expect(screen.getByText(/مختبر/)).toBeInTheDocument()
  })

  it('renders the 6 tab navigation links', () => {
    render(<App />)
    const nav = screen.getByRole('navigation', { name: 'تبويبات' })
    const tabs = ['القياس', 'السند', 'الرواة', 'العلل', 'الاختبار', 'التعليم']
    for (const label of tabs) {
      expect(within(nav).getByText(new RegExp(label))).toBeInTheDocument()
    }
  })

  it('lands on /measure by default and shows the measure dashboard', () => {
    render(<App />)
    // The default redirects to /measure → shows «لوحة القياس» (real F7 component)
    expect(screen.getByText('لوحة القياس')).toBeInTheDocument()
  })
})
