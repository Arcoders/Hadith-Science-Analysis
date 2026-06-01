/**
 * Interactive (static) quiz engine. Port of quiz.js:155-278 (renderCurrent
 * + handleAnswer + renderResults). Local state with useReducer — the quiz is
 * self-contained, it does not need a global store.
 */
import { useReducer } from 'react'
import { Award, Check, X } from 'lucide-react'
import type { QuizQuestion } from '../../data/quiz/questions'
import { gradeQuiz, choiceLetter } from './quizLogic'
import styles from './QuizRunner.module.css'

interface Answer {
  q: QuizQuestion
  chosen: number
  correct: boolean
}

interface QuizState {
  index: number
  answers: Answer[]
  /** option chosen for the current question (null = unanswered). */
  selected: number | null
}

type Action = { type: 'answer'; chosen: number } | { type: 'next' }

function reducer(state: QuizState, action: Action, questions: readonly QuizQuestion[]): QuizState {
  switch (action.type) {
    case 'answer': {
      if (state.selected != null) return state // already answered
      const q = questions[state.index]!
      const correct = action.chosen === q.correct
      return {
        ...state,
        selected: action.chosen,
        answers: [...state.answers, { q, chosen: action.chosen, correct }],
      }
    }
    case 'next':
      return { ...state, index: state.index + 1, selected: null }
    default:
      return state
  }
}

interface QuizRunnerProps {
  questions: readonly QuizQuestion[]
  onRestart: () => void
}

export function QuizRunner({ questions, onRestart }: QuizRunnerProps) {
  const [state, dispatch] = useReducer((s: QuizState, a: Action) => reducer(s, a, questions), {
    index: 0,
    answers: [],
    selected: null,
  })

  if (state.index >= questions.length) {
    return <Results answers={state.answers} total={questions.length} onRestart={onRestart} />
  }

  const q = questions[state.index]!
  const num = state.index + 1
  const tot = questions.length
  const answeredCount = state.answers.length
  const correctCount = state.answers.filter((a) => a.correct).length
  const runningPct = Math.round((correctCount / Math.max(1, answeredCount)) * 100)
  const isAnswered = state.selected != null

  return (
    <div>
      <div className={styles['progressRow']}>
        <div className={styles['progress']}>
          <div
            className={styles['progressFill']}
            style={{ width: `${Math.round((num / tot) * 100)}%` }}
          />
        </div>
        <span className="mini muted">
          {num}/{tot}
        </span>
        <span className="pill ok">{runningPct}%</span>
      </div>

      <div className={`card ${styles['questionCard']}`}>
        <div className="mini muted" style={{ marginBottom: 8 }}>
          السؤال {num}
        </div>
        <p className={styles['questionText']}>{q.question}</p>
      </div>

      <div className={styles['choices']}>
        {q.choices.map((c, i) => {
          let stateClass = ''
          if (isAnswered) {
            if (i === q.correct) stateClass = styles['correct']!
            else if (i === state.selected) stateClass = styles['wrong']!
          }
          return (
            <button
              key={i}
              type="button"
              className={`${styles['choice']} ${stateClass}`}
              disabled={isAnswered}
              onClick={() => dispatch({ type: 'answer', chosen: i })}
            >
              {choiceLetter(i)}. {c}
            </button>
          )
        })}
      </div>

      {isAnswered ? (
        <Feedback
          correct={state.selected === q.correct}
          q={q}
          isLast={num >= tot}
          onNext={() => dispatch({ type: 'next' })}
        />
      ) : null}
    </div>
  )
}

function Feedback({
  correct,
  q,
  isLast,
  onNext,
}: {
  correct: boolean
  q: QuizQuestion
  isLast: boolean
  onNext: () => void
}) {
  const tone = correct ? 'ok' : 'bad'
  return (
    <div className={styles['feedback']}>
      <div className={`card ${styles['fbCard']} ${styles[tone]}`}>
        <div className={styles['fbHead']} style={{ color: `var(--${tone})` }}>
          {correct ? <Check size={16} aria-hidden="true" /> : <X size={16} aria-hidden="true" />}
          <span>{correct ? 'إجابة صحيحة!' : `الإجابة: ${q.choices[q.correct]}`}</span>
        </div>
        <p className={`mini ${styles['fbExpl']}`}>{q.explanation}</p>
      </div>
      <button className={`btn ${styles['nextBtn']}`} onClick={onNext}>
        {isLast ? 'عرض النتائج ←' : 'السؤال التالي ←'}
      </button>
    </div>
  )
}

function Results({
  answers,
  total,
  onRestart,
}: {
  answers: readonly Answer[]
  total: number
  onRestart: () => void
}) {
  const correct = answers.filter((a) => a.correct).length
  const pct = Math.round((correct / total) * 100)
  const grade = gradeQuiz(correct, total)

  return (
    <div>
      <div className={`card ${styles['resultCard']}`}>
        <div className={styles['resultEmoji']} style={{ color: `var(--${grade.c})` }}>
          <Award size={40} aria-hidden="true" />
        </div>
        <div className={styles['resultPct']} style={{ color: `var(--${grade.c})` }}>
          {pct}%
        </div>
        <div className="mini muted">
          {correct}/{total} إجابة صحيحة
        </div>
        <span
          className={`pill ${grade.c}`}
          style={{ marginTop: 8, display: 'inline-block', fontSize: 13 }}
        >
          {grade.t}
        </span>
      </div>

      <div className="card" style={{ marginBottom: 12 }}>
        <h3 style={{ marginTop: 0 }}>مراجعة الإجابات</h3>
        {answers.map((a, i) => (
          <div key={i} className={styles['reviewItem']}>
            <div className="row" style={{ gap: 8, alignItems: 'flex-start' }}>
              <span
                className={`dot ${a.correct ? 'ok' : 'bad'}`}
                style={{ marginTop: 5, flexShrink: 0 }}
              />
              <div>
                <div className="mini" style={{ marginBottom: 3 }}>
                  {a.q.question.slice(0, 80)}…
                </div>
                {!a.correct ? (
                  <div className="mini" style={{ color: 'var(--ok-fg)' }}>
                    الصواب: {a.q.choices[a.q.correct]}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="row" style={{ gap: 8 }}>
        <button className="btn" onClick={onRestart} style={{ flex: 1 }}>
          أسئلة جديدة
        </button>
      </div>
    </div>
  )
}
