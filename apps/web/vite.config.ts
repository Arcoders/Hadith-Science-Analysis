import { defineConfig } from 'vite'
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
})
