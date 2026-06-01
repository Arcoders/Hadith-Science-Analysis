import { defineConfig, configDefaults } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'node:path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@sona/engine': path.resolve(__dirname, '../../packages/engine/src/index.ts'),
      '@sona/narrator-data': path.resolve(__dirname, '../../packages/narrator-data/src/index.ts'),
      '@sona/domain-types': path.resolve(__dirname, '../../packages/domain-types/src/index.ts'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    // Los specs de Playwright (tests/e2e/**) usan su propio runner; vitest no
    // debe colectarlos — su `test.describe` lanza fuera del contexto de PW.
    exclude: [...configDefaults.exclude, 'tests/e2e/**'],
    // Varios tests de integración corren el matcher completo (bestNarratorMatch
    // sobre ~3.3k narradores con jaro-winkler ≈ 2.5s por análisis). Las pruebas
    // del store hacen 2 análisis encadenados → headroom necesario. F-perf
    // (índice trigram) reducirá esto; por ahora el timeout generoso es correcto.
    testTimeout: 30000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'json'],
      // The engine now lives in @sona/engine (../../packages/engine); the web's
      // suite exercises it through the alias, so coverage is attributed there.
      include: ['../../packages/engine/src/**/*.ts', 'src/features/**/*.{ts,tsx}'],
      thresholds: {
        '../../packages/engine/src/**/*.ts': {
          lines: 85,
          functions: 85,
          branches: 80,
          statements: 85,
        },
      },
    },
  },
})
