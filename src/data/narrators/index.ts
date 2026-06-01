/**
 * Re-export shim → `@sona/narrator-data`.
 *
 * The narrator corpus now lives in `packages/narrator-data` (shared by the web
 * client and the AdonisJS backend, and the future Postgres seeder). Kept at the
 * original path so the engine façade's `@/data/narrators` import resolves
 * unchanged.
 */
export * from '@sona/narrator-data'
