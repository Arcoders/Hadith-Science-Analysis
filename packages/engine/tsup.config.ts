import { defineConfig } from 'tsup'

/**
 * Builds the pure engine to ESM JS + type declarations for Node consumers
 * (apps/api). The web app does NOT use this output — it consumes the TS source
 * directly via a Vite/tsconfig alias (one isomorphic source, two consumers).
 *
 * `noExternal: [/^@sona\//]` inlines the types-only `@sona/domain-types`
 * package so the built engine is self-contained at runtime.
 */
export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  dts: true,
  clean: true,
  sourcemap: true,
  noExternal: [/^@sona\//],
})
