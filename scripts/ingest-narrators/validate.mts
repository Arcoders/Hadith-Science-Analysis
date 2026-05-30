/**
 * Validadores de IntermediateRecord. Clasifica entries en tres pools:
 *   - valid:   todos los campos críticos presentes y coherentes
 *   - review:  algún campo faltante o sospechoso; no se emite pero se reporta
 *   - rejected: violación dura (sin nombre, layer inválido, birth>death)
 */
import type { IntermediateRecord } from './parse.mts'
import { GRADE_MAP } from '../../src/engine/constants.ts'

export type ValidationOutcome = 'valid' | 'review' | 'rejected'

export interface ValidationResult {
  record: IntermediateRecord
  outcome: ValidationOutcome
  issues: string[]
}

/** Ventana razonable de fallecimiento por طبقة (años hijri). ±15 holgura. */
const LAYER_DEATH_WINDOW: Record<number, [number, number]> = {
  1: [10, 110],
  2: [60, 130],
  3: [80, 150],
  4: [100, 170],
  5: [110, 190],
  6: [130, 220],
  7: [160, 250],
  8: [180, 270],
  9: [200, 290],
  10: [210, 330],
}

export function validateRecord(rec: IntermediateRecord): ValidationResult {
  const issues: string[] = []
  let outcome: ValidationOutcome = 'valid'

  if (!rec.name) {
    issues.push('missing name')
    return { record: rec, outcome: 'rejected', issues }
  }

  if (rec.layer == null) {
    issues.push('missing layer')
    outcome = 'review'
  } else if (rec.layer < 1 || rec.layer > 10) {
    issues.push(`invalid layer ${rec.layer}`)
    return { record: rec, outcome: 'rejected', issues }
  }

  if (rec.gradeText == null) {
    issues.push('missing gradeText')
    outcome = 'review'
  } else if (!(rec.gradeText in GRADE_MAP)) {
    issues.push(`unrecognized gradeText '${rec.gradeText}'`)
    outcome = 'review'
  }

  if (rec.birth != null && rec.death != null && rec.birth > rec.death) {
    issues.push(`birth ${rec.birth} > death ${rec.death}`)
    return { record: rec, outcome: 'rejected', issues }
  }

  if (rec.death != null && rec.layer != null) {
    const window = LAYER_DEATH_WINDOW[rec.layer]
    if (window) {
      const [lo, hi] = window
      if (rec.death < lo || rec.death > hi) {
        issues.push(`death ${rec.death} outside layer ${rec.layer} window [${lo}..${hi}]`)
        outcome = 'review'
      }
    }
  }

  return { record: rec, outcome, issues }
}

export function classifyRecords(records: IntermediateRecord[]): {
  valid: ValidationResult[]
  review: ValidationResult[]
  rejected: ValidationResult[]
} {
  const valid: ValidationResult[] = []
  const review: ValidationResult[] = []
  const rejected: ValidationResult[] = []
  for (const rec of records) {
    const result = validateRecord(rec)
    if (result.outcome === 'valid') valid.push(result)
    else if (result.outcome === 'review') review.push(result)
    else rejected.push(result)
  }
  return { valid, review, rejected }
}
