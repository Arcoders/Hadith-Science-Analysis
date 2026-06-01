import { defineConfig } from 'tsup'

/**
 * Builds the API contracts (Zod = single source of truth) to ESM + types for
 * Node (apps/api). `zod` stays external — it's a real runtime dependency shared
 * with consumers. The web app can consume the TS source via alias.
 */
export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  dts: true,
  clean: true,
  sourcemap: true,
})
