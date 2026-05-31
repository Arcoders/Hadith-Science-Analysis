/**
 * Formatting helpers — literal port of the c:/SONA/js/ui.js functions
 * (scoreClass:11, pct:17, quantiles:55). Kept pure and testable.
 */
import type { HadithGrade } from '../engine'

export type ColorClass = 'ok' | 'warn' | 'bad' | ''

/** Color for a 0-100 score (ui.js:11). */
export function scoreClass(v: number): ColorClass {
  if (v >= 80) return 'ok'
  if (v >= 65) return ''
  if (v >= 45) return 'warn'
  return 'bad'
}

/** Color for a 0-1 gradeValue (ui.js:18). */
export function gradeClass(v: number): Exclude<ColorClass, ''> {
  return v >= 0.85 ? 'ok' : v >= 0.65 ? 'warn' : 'bad'
}

/** 0-1 → "NN%" (ui.js:17). */
export function pct(v: number | null | undefined): string {
  return `${Math.round((v || 0) * 100)}%`
}

/** [q25, q75] rounded (ui.js:55). Linear interpolation. */
export function quantiles(arr: readonly number[]): [number, number] {
  if (!arr.length) return [NaN, NaN]
  const a = [...arr].sort((x, y) => x - y)
  const q = (p: number): number => {
    const i = (a.length - 1) * p
    const lo = Math.floor(i)
    const hi = Math.ceil(i)
    return lo === hi ? a[lo]! : a[lo]! + (a[hi]! - a[lo]!) * (i - lo)
  }
  return [Math.round(q(0.25)), Math.round(q(0.75))]
}

/** Classification → pill color map (ui.js:270). */
export function classifyColor(g: HadithGrade): Exclude<ColorClass, ''> | 'info' {
  switch (g) {
    case 'صحيح':
    case 'حسن':
      return 'ok'
    case 'حسن لغيره':
    case 'ضعيف':
      return 'warn'
    case 'ضعيف جداً':
    case 'موضوع':
      return 'bad'
    default:
      return 'info'
  }
}
