/**
 * DB pública combinada: original (frozen, 140) + extras (hand-curated, F4+).
 *
 * Para tests de parity, importa NARRATORS_DB_ORIGINAL — preserva el comportamiento
 * exacto del JS legacy. Para producción y baseline, importa NARRATORS_DB (combinada).
 */
import { NARRATORS_DB_ORIGINAL } from './db'
import { NARRATORS_DB_EXTRAS } from './db-extras'
import { NARRATORS_DB_TAQRIB } from './taqrib'

export { NARRATORS_DB_ORIGINAL, NARRATORS_DB_EXTRAS, NARRATORS_DB_TAQRIB }

/**
 * Combina las tres DBs:
 *   - ORIGINAL: 140 frozen (port del JS legacy)
 *   - EXTRAS:   hand-curated F4+ (con sources obligatorias)
 *   - TAQRIB:   bulk-ingested desde الشاملة (auto-generated)
 *
 * Orden importa: EXTRAS van antes que TAQRIB porque las hand-curated son
 * más ricas (teachers/students/aliases). Si dos entries empatan en score
 * de bestMatch, gana el EXTRAS por aparecer primero.
 */
export const NARRATORS_DB: ReadonlyArray<(typeof NARRATORS_DB_ORIGINAL)[number]> = [
  ...NARRATORS_DB_ORIGINAL,
  ...NARRATORS_DB_EXTRAS,
  ...NARRATORS_DB_TAQRIB,
]
