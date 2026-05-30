/**
 * verbScore con penalización de تدليس. Port literal de engine.js:45-57.
 * La penalización مدلس + عن es la pieza más sutilmente correcta del motor.
 */
import type { NarratorRecord } from '../types'
import { VERB_SCORES } from '../constants'

export const VERB_REGEX = new RegExp(
  `\\s*(حدثنا|حدثني|حدّثنا|حدّثني|أخبرنا|أخبرني|أنبأنا|أنبأني|سمعت|قرأت|كتب إلي|قال|ذكر|عن)\\s*`,
  'g',
)

export function verbScore(verb: string, narrator: NarratorRecord): number {
  const base = VERB_SCORES[verb] ?? 0.65
  if (verb === 'عن' && narrator.mudallis) {
    const lvl = narrator.tadlisLevel || 1
    if (lvl >= 3) return 0.35
    if (lvl >= 2) return 0.45
    return 0.6
  }
  if (verb === 'عن' && !narrator.mudallis) return 0.85
  return base
}
