/**
 * App engine façade (composition root).
 *
 * Re-exports the pure, data-agnostic engine from `@sona/engine` and binds it to
 * the bundled narrator DB to expose the singletons the web app consumes. This
 * is the ONE place that couples the engine to data; the package itself stays
 * pure so it can also run server-side (`apps/api`) against Postgres.
 *
 * All `@/engine` imports across the app resolve here, unchanged.
 */
export * from '@sona/engine'

import { Engine } from '@sona/engine'
import { NARRATORS_DB, NARRATORS_DB_ORIGINAL, NARRATORS_DB_EXTRAS } from '@/data/narrators'

/** Production singleton — combined DB (original + F4+ extras). */
export const ENGINE = new Engine(NARRATORS_DB)

/**
 * Frozen singleton — only the legacy-JS narrators (NARRATORS_DB_ORIGINAL),
 * the parity baseline against the original JS engine snapshot.
 */
export const ENGINE_ORIGINAL = new Engine(NARRATORS_DB_ORIGINAL)

export { NARRATORS_DB, NARRATORS_DB_ORIGINAL, NARRATORS_DB_EXTRAS }
