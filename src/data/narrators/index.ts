/**
 * Combined public DB: original (frozen, 105) + extras (hand-curated, F4+).
 *
 * For parity tests, import NARRATORS_DB_ORIGINAL — it preserves the exact
 * legacy-JS behavior. For production and baseline, import NARRATORS_DB (combined).
 */
import { NARRATORS_DB_ORIGINAL } from './db'
import { NARRATORS_DB_EXTRAS } from './db-extras'
import { NARRATORS_DB_TAQRIB } from './taqrib'

export { NARRATORS_DB_ORIGINAL, NARRATORS_DB_EXTRAS, NARRATORS_DB_TAQRIB }

/**
 * Combines the three DBs:
 *   - ORIGINAL: 105 frozen (legacy-JS port)
 *   - EXTRAS:   hand-curated F4+ (with mandatory sources)
 *   - TAQRIB:   bulk-ingested from الشاملة (auto-generated)
 *
 * Order matters: EXTRAS come before TAQRIB because the hand-curated ones are
 * richer (teachers/students/aliases). If two entries tie on bestMatch score,
 * EXTRAS wins by appearing first.
 */
export const NARRATORS_DB: ReadonlyArray<(typeof NARRATORS_DB_ORIGINAL)[number]> = [
  ...NARRATORS_DB_ORIGINAL,
  ...NARRATORS_DB_EXTRAS,
  ...NARRATORS_DB_TAQRIB,
]
