import { defineConfig } from 'tsup'

/**
 * Builds the bundled narrator corpus (105 frozen + 8 curated + 3240 تقريب) to
 * ESM JS + types for Node consumers (apps/api). The web app consumes the TS
 * source directly via alias. This package is the interim source of narrators
 * for the server engine until the Postgres-backed NarratorRepository lands
 * (plan §2 + §8); the DB seeder will read from here.
 */
export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  dts: true,
  clean: true,
  sourcemap: true,
  noExternal: [/^@sona\//],
})
