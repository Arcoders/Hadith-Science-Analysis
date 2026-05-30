/**
 * Helpers de color para las visualizaciones del isnad. Port literal de
 * c:/SONA/js/visualizer.js:17-30 (gradeColor + verbColor). Los umbrales y hex
 * exactos se preservan — son la paleta calibrada del original.
 */
import type { AnalyzedLink, NarratorRecord } from '../../engine'

export interface GradePalette {
  stroke: string
  bg: string
  text: string
}

export function gradeColor(v: number): GradePalette {
  if (v >= 0.9) return { stroke: '#3ddc97', bg: '#0b2218', text: '#3ddc97' }
  if (v >= 0.75) return { stroke: '#7ed9a8', bg: '#0f2720', text: '#7ed9a8' }
  if (v >= 0.6) return { stroke: '#ffb703', bg: '#2b1e00', text: '#ffb703' }
  if (v >= 0.4) return { stroke: '#ff8c42', bg: '#271500', text: '#ff8c42' }
  return { stroke: '#ef476f', bg: '#250a14', text: '#ef476f' }
}

const SAMA_VERBS = ['حدثنا', 'حدثني', 'سمعت']
const IKHBAR_VERBS = ['أخبرنا', 'أخبرني', 'أنبأنا', 'أنبأني']

export function verbColor(verb: string | undefined, isTadlis: boolean): string {
  if (isTadlis) return '#ef476f'
  if (verb && SAMA_VERBS.includes(verb)) return '#3ddc97'
  if (verb && IKHBAR_VERBS.includes(verb)) return '#6aa0ff'
  return '#ffb703'
}

/**
 * Deriva la lista ordenada de narradores de un isnad analizado:
 * [student[0], teacher[0], teacher[1], …]. Equivale a
 * `[analysis[0].student, ...analysis.map(l => l.teacher)]`.
 */
export function chainNodes(links: readonly AnalyzedLink[]): NarratorRecord[] {
  if (!links.length) return []
  return [links[0]!.student, ...links.map((l) => l.teacher)]
}
