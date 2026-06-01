/**
 * Re-export shim → `@sona/domain-types`.
 *
 * The hadith domain types now live in `packages/domain-types` (one source of
 * truth shared by the web client and the AdonisJS backend). This file is kept
 * at its original path so that existing imports — the engine's own
 * `./types`, the data layer's `../../engine/types`, and the public engine
 * barrel — keep resolving unchanged.
 */
export * from '@sona/domain-types'
