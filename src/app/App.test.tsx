import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { App } from './App'

describe('App shell', () => {
  it('renders the brand in the topbar', () => {
    render(<App />)
    expect(screen.getByText(/مختبر/)).toBeInTheDocument()
  })

  it('renders the primary navigation with all destinations', () => {
    render(<App />)
    const nav = screen.getByRole('navigation', { name: 'التنقل الرئيسي' })
    const items = ['نظرة عامة', 'القياس', 'السند', 'الرواة', 'العلل', 'الاختبار', 'التعليم']
    for (const label of items) {
      expect(within(nav).getByText(new RegExp(label))).toBeInTheDocument()
    }
  })

  it('lands on /overview by default and shows the dashboard', async () => {
    render(<App />)
    // The default redirects to /overview (code-split) → KPI card label is unique
    // to the OverviewPage (the nav also has a «نظرة عامة» link).
    expect(await screen.findByText('إجمالي التحاليل')).toBeInTheDocument()
  })
})
