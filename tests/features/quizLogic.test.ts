/**
 * F11 — tests de la lógica pura del quiz + integridad de los datos. Entorno node.
 */
import { describe, it, expect } from 'vitest'
import { pickQuestions, gradeQuiz, choiceLetter } from '../../src/features/quiz/quizLogic'
import { STATIC_QUESTIONS } from '../../src/data/quiz/questions'
import { GLOSSARY } from '../../src/data/education/glossary'
import { CRITERIA_DETAIL } from '../../src/data/education/criteria'
import { CASE_STUDIES } from '../../src/data/education/caseStudies'

describe('pickQuestions', () => {
  it('returns exactly `count` questions when enough exist', () => {
    expect(pickQuestions(STATIC_QUESTIONS, 5)).toHaveLength(5)
    expect(pickQuestions(STATIC_QUESTIONS, 10)).toHaveLength(10)
  })

  it('caps at the bank size when count exceeds it', () => {
    expect(pickQuestions(STATIC_QUESTIONS, 999)).toHaveLength(STATIC_QUESTIONS.length)
  })

  it('is deterministic with a fixed rng', () => {
    const rng = () => 0.42
    const a = pickQuestions(STATIC_QUESTIONS, 5, rng)
    const b = pickQuestions(STATIC_QUESTIONS, 5, rng)
    expect(a.map((q) => q.id)).toEqual(b.map((q) => q.id))
  })

  it('only returns questions from the bank', () => {
    const ids = new Set(STATIC_QUESTIONS.map((q) => q.id))
    for (const q of pickQuestions(STATIC_QUESTIONS, 10)) {
      expect(ids.has(q.id)).toBe(true)
    }
  })
})

describe('gradeQuiz', () => {
  it('maps percentages to the legacy grade bands', () => {
    expect(gradeQuiz(10, 10)).toEqual({ t: 'ممتاز', c: 'ok' })
    expect(gradeQuiz(8, 10)).toEqual({ t: 'جيد جداً', c: 'ok' })
    expect(gradeQuiz(6, 10)).toEqual({ t: 'جيد', c: 'warn' })
    expect(gradeQuiz(3, 10)).toEqual({ t: 'بحاجة للمراجعة', c: 'bad' })
  })
  it('handles zero total without NaN', () => {
    expect(gradeQuiz(0, 0).c).toBe('bad')
  })
})

describe('choiceLetter', () => {
  it('produces the legacy Unicode sequence from U+0627 (ا ب ة ت)', () => {
    // Port literal de String.fromCharCode(0x0627 + i): secuencia Unicode, no أبجد.
    expect(choiceLetter(0)).toBe('ا')
    expect(choiceLetter(1)).toBe('ب')
    expect(choiceLetter(2)).toBe('ة')
    expect(choiceLetter(3)).toBe('ت')
  })
})

describe('quiz data integrity', () => {
  it('has 10 questions, each with a valid correct index', () => {
    expect(STATIC_QUESTIONS).toHaveLength(10)
    for (const q of STATIC_QUESTIONS) {
      expect(q.correct).toBeGreaterThanOrEqual(0)
      expect(q.correct).toBeLessThan(q.choices.length)
      expect(q.choices.length).toBeGreaterThanOrEqual(2)
      expect(q.explanation.length).toBeGreaterThan(0)
    }
  })

  it('has unique question ids', () => {
    const ids = STATIC_QUESTIONS.map((q) => q.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('education data integrity', () => {
  it('glossary has 18 terms with non-empty defs', () => {
    expect(GLOSSARY).toHaveLength(18)
    expect(GLOSSARY.every((g) => g.def.length > 0 && g.en.length > 0)).toBe(true)
  })
  it('criteria covers the 5 weights w1..w5', () => {
    expect(CRITERIA_DETAIL.map((c) => c.id)).toEqual(['w1', 'w2', 'w3', 'w4', 'w5'])
  })
  it('case studies all have isnad + matn + expected grade', () => {
    expect(CASE_STUDIES.length).toBeGreaterThanOrEqual(4)
    expect(CASE_STUDIES.every((c) => c.isnad && c.matn && c.gradeExpected)).toBe(true)
  })
})
