import { defineConfig, configDefaults } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'node:path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@sona/engine': path.resolve(__dirname, './packages/engine/src/index.ts'),
      '@sona/narrator-data': path.resolve(__dirname, './packages/narrator-data/src/index.ts'),
      '@sona/domain-types': path.resolve(__dirname, './packages/domain-types/src/index.ts'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    // Los specs de Playwright (tests/e2e/**) usan su propio runner; vitest no
    // debe colectarlos — su `test.describe` lanza fuera del contexto de PW.
    // apps/** tiene su propio runner (Japa, Postgres real) — fuera del vitest del web.
    exclude: [...configDefaults.exclude, 'tests/e2e/**', 'apps/**', 'packages/**'],
    // Varios tests de integración corren el matcher completo (bestNarratorMatch
    // sobre ~3.3k narradores con jaro-winkler ≈ 2.5s por análisis). Las pruebas
    // del store hacen 2 análisis encadenados → headroom necesario. F-perf
    // (índice trigram) reducirá esto; por ahora el timeout generoso es correcto.
    testTimeout: 30000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'json'],
      include: ['src/engine/**/*.ts', 'src/features/**/*.{ts,tsx}'],
      thresholds: {
        'src/engine/**/*.ts': {
          lines: 85,
          functions: 85,
          branches: 80,
          statements: 85,
        },
      },
    },
  },
})
