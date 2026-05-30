/**
 * Helpers de formato — port literal de las funciones de c:/SONA/js/ui.js
 * (scoreClass:11, pct:17, quantiles:55). Mantenidos puros y testeables.
 */
import type { HadithGrade } from '../engine'

export type ColorClass = 'ok' | 'warn' | 'bad' | ''

/** Color del score 0-100 (ui.js:11). */
export function scoreClass(v: number): ColorClass {
  if (v >= 80) return 'ok'
  if (v >= 65) return ''
  if (v >= 45) return 'warn'
  return 'bad'
}

/** Color de un gradeValue 0-1 (ui.js:18). */
export function gradeClass(v: number): Exclude<ColorClass, ''> {
  return v >= 0.85 ? 'ok' : v >= 0.65 ? 'warn' : 'bad'
}

/** 0-1 → "NN%" (ui.js:17). */
export function pct(v: number | null | undefined): string {
  return `${Math.round((v || 0) * 100)}%`
}

/** [q25, q75] redondeados (ui.js:55). Interpolación lineal. */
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

/** Mapa clasificación → color del pill (ui.js:270). */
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
