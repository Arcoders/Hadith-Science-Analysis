// @vitest-environment jsdom
/**
 * F11 — render tests de QuizPage/QuizRunner + EducationPage. Requiere jsdom
 * (CI con Node moderno).
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QuizPage } from '../../src/features/quiz/QuizPage'
import { QuizRunner } from '../../src/features/quiz/QuizRunner'
import { EducationPage } from '../../src/features/education/EducationPage'
import { STATIC_QUESTIONS } from '../../src/data/quiz/questions'
import { useAnalysisStore } from '../../src/store/analysisStore'

describe('QuizPage', () => {
  it('shows the setup and starts the quiz on click', () => {
    render(<QuizPage />)
    expect(screen.getByText(/اختبار معلوماتك/)).toBeInTheDocument()
    fireEvent.click(screen.getByText('ابدأ الاختبار'))
    // running → muestra una pregunta (progreso x/5)
    expect(screen.getByText(/^السؤال 1$/)).toBeInTheDocument()
  })
})

describe('QuizRunner', () => {
  it('grades a correct answer and advances to results', () => {
    const single = [STATIC_QUESTIONS[0]!]
    render(<QuizRunner questions={single} onRestart={() => {}} />)
    const q = single[0]!
    // click la opción correcta
    const correctBtn = screen.getByText(new RegExp(q.choices[q.correct]!.slice(0, 10)))
    fireEvent.click(correctBtn)
    expect(screen.getByText(/إجابة صحيحة/)).toBeInTheDocument()
    fireEvent.click(screen.getByText(/عرض النتائج/))
    // resultados → 100%
    expect(screen.getByText('100%')).toBeInTheDocument()
  })

  it('marks a wrong answer and reveals the correct one', () => {
    const single = [STATIC_QUESTIONS[0]!]
    render(<QuizRunner questions={single} onRestart={() => {}} />)
    const q = single[0]!
    const wrongIdx = q.correct === 0 ? 1 : 0
    fireEvent.click(screen.getByText(new RegExp(q.choices[wrongIdx]!.slice(0, 10))))
    expect(screen.getByText(/الإجابة:/)).toBeInTheDocument()
  })
})

describe('EducationPage', () => {
  beforeEach(() => {
    useAnalysisStore.setState({ current: null, history: [], isnad: '', matn: '' })
  })

  function renderEdu() {
    return render(
      <MemoryRouter>
        <EducationPage />
      </MemoryRouter>,
    )
  }

  it('renders criteria, case studies and glossary', () => {
    renderEdu()
    expect(screen.getByText(/منهجية علم الحديث/)).toBeInTheDocument()
    // "السلسلة الذهبية" aparece como دراسة حالة Y término del معجم → varios
    expect(screen.getAllByText('السلسلة الذهبية').length).toBeGreaterThan(0)
    expect(screen.getByText(/معجم المصطلحات/)).toBeInTheDocument()
  })

  it('expands a criterion accordion on click', () => {
    renderEdu()
    const header = screen.getByText('الاتصال ولقاء الرواة')
    fireEvent.click(header)
    expect(screen.getByText(/ابن المديني/)).toBeInTheDocument()
  })

  it('filters the glossary by search', () => {
    renderEdu()
    const search = screen.getByLabelText('بحث في المصطلحات')
    fireEvent.change(search, { target: { value: 'تدليس' } })
    expect(screen.getByText('التدليس')).toBeInTheDocument()
    expect(screen.queryByText('الإسناد')).toBeNull()
  })

  it('loads a case study into the analysis store', () => {
    renderEdu()
    const loadButtons = screen.getAllByText(/تحميل وتحليل/)
    fireEvent.click(loadButtons[0]!)
    expect(useAnalysisStore.getState().current).not.toBeNull()
  })
})
