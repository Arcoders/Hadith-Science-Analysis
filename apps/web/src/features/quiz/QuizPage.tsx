/**
 * الاختبار tab — setup (count selection) → QuizRunner. No AI (MVP).
 * Structural port of index.html #tab-quiz + quiz.js (static mode).
 */
import { useState } from 'react'
import { STATIC_QUESTIONS, type QuizQuestion } from '../../data/quiz/questions'
import { SectionHeading } from '../../shared/ui'
import { pickQuestions } from './quizLogic'
import { QuizRunner } from './QuizRunner'

const COUNT_OPTIONS = [5, 10, 15]

export function QuizPage() {
  const [running, setRunning] = useState<QuizQuestion[] | null>(null)
  const [count, setCount] = useState(5)

  const start = () => setRunning(pickQuestions(STATIC_QUESTIONS, count))

  if (running) {
    return (
      <div className="grid" style={{ gap: 12 }}>
        <div className="card">
          <QuizRunner
            key={running.map((q) => q.id).join('-')}
            questions={running}
            onRestart={start}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="grid" style={{ gap: 12 }}>
      <div className="card">
        <SectionHeading>اختبار معلوماتك في علم الحديث</SectionHeading>
        <p className="muted mini">
          اختبر فهمك للمصطلحات والمعايير الكلاسيكية. {STATIC_QUESTIONS.length} أسئلة في البنك،
          تُختار عشوائياً.
        </p>
        <div className="grid g2" style={{ gap: 8, margin: '10px 0' }}>
          <label className="mini">
            عدد الأسئلة
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              aria-label="عدد الأسئلة"
            >
              {COUNT_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n} أسئلة
                </option>
              ))}
            </select>
          </label>
        </div>
        <button className="btn" onClick={start} style={{ width: '100%' }}>
          ابدأ الاختبار
        </button>
      </div>
    </div>
  )
}
