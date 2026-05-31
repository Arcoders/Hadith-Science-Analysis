/**
 * Pure quiz logic (no React) — shuffle + pick + grading. Port of
 * shuffleAndPick (quiz.js:145) and the نتائج logic (quiz.js:242).
 */
import type { QuizQuestion } from '../../data/quiz/questions'

/** Fisher-Yates with injectable rng (default Math.random) → testable. */
export function pickQuestions(
  all: readonly QuizQuestion[],
  count: number,
  rng: () => number = Math.random,
): QuizQuestion[] {
  const a = [...all]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j]!, a[i]!]
  }
  return a.slice(0, Math.min(count, a.length))
}

export interface GradeResult {
  t: string
  c: 'ok' | 'warn' | 'bad'
}

/** Label + color by percentage. Port of quiz.js:242. */
export function gradeQuiz(correct: number, total: number): GradeResult {
  const pct = total > 0 ? Math.round((correct / total) * 100) : 0
  if (pct >= 90) return { t: 'ممتاز', c: 'ok' }
  if (pct >= 75) return { t: 'جيد جداً', c: 'ok' }
  if (pct >= 60) return { t: 'جيد', c: 'warn' }
  return { t: 'بحاجة للمراجعة', c: 'bad' }
}

/** Arabic letter (أ، ب، ج، د) for option i. Port of quiz.js:187. */
export function choiceLetter(i: number): string {
  return String.fromCharCode(0x0627 + i)
}
