/**
 * Color helpers for the isnad visualizations — now theme-aware.
 *
 * The grade BANDS (thresholds 0.9 / 0.75 / 0.6 / 0.4) are preserved from the
 * original visualizer; only the values are tokenized so light/dark themes both
 * render correctly. Returned strings are CSS `var(--…)` / `color-mix(…)`
 * references that resolve in SVG `fill`/`stroke`. `bg` is a faint tint of the
 * grade over the page, so a node reads as a tinted leaf (not a dark block).
 */
import type { AnalyzedLink, NarratorRecord } from '../../engine'

export interface GradePalette {
  stroke: string
  bg: string
  text: string
}

/** Faint tint of a grade token over the raised paper, for node backgrounds. */
function tint(token: string): string {
  return `color-mix(in srgb, var(${token}) 14%, var(--paper-raised))`
}

export function gradeColor(v: number): GradePalette {
  if (v >= 0.9)
    return { stroke: 'var(--grade-sahih)', bg: tint('--grade-sahih'), text: 'var(--grade-sahih)' }
  if (v >= 0.75)
    return { stroke: 'var(--grade-hasan)', bg: tint('--grade-hasan'), text: 'var(--grade-hasan)' }
  if (v >= 0.6)
    return { stroke: 'var(--grade-daif)', bg: tint('--grade-daif'), text: 'var(--grade-daif)' }
  if (v >= 0.4)
    return {
      stroke: 'color-mix(in srgb, var(--grade-daif) 50%, var(--grade-mawdu))',
      bg: 'color-mix(in srgb, var(--grade-mawdu) 12%, var(--paper-raised))',
      text: 'color-mix(in srgb, var(--grade-daif) 50%, var(--grade-mawdu))',
    }
  return { stroke: 'var(--grade-mawdu)', bg: tint('--grade-mawdu'), text: 'var(--grade-mawdu)' }
}

const SAMA_VERBS = ['حدثنا', 'حدثني', 'سمعت']
const IKHBAR_VERBS = ['أخبرنا', 'أخبرني', 'أنبأنا', 'أنبأني']

export function verbColor(verb: string | undefined, isTadlis: boolean): string {
  if (isTadlis) return 'var(--grade-mawdu)'
  if (verb && SAMA_VERBS.includes(verb)) return 'var(--grade-sahih)'
  if (verb && IKHBAR_VERBS.includes(verb)) return 'var(--accent-2)'
  return 'var(--grade-daif)'
}

/** Meeting-probability status → token (centralizes the old inline ternary). */
export function meetColor(status: string | undefined): string {
  if (status === 'ok') return 'var(--grade-sahih)'
  if (status === 'warn') return 'var(--grade-daif)'
  return 'var(--grade-mawdu)'
}

/**
 * Derives the ordered list of narrators from an analyzed isnad:
 * [student[0], teacher[0], teacher[1], …]. Equivalent to
 * `[analysis[0].student, ...analysis.map(l => l.teacher)]`.
 */
export function chainNodes(links: readonly AnalyzedLink[]): NarratorRecord[] {
  if (!links.length) return []
  return [links[0]!.student, ...links.map((l) => l.teacher)]
}
