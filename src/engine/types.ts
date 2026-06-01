/**
 * Re-export shim → `@sona/domain-types`.
 *
 * Kept at the engine's original path so the data layer's relative
 * `../../engine/types` imports and any `@/engine/types` consumers resolve
 * unchanged. The real domain types live in `packages/domain-types`.
 */
export * from '@sona/domain-types'
