import { defineConfig } from 'vitest/config'
import path from 'path'

const projectRoot = path.resolve(__dirname)

export default defineConfig({
  root: projectRoot,
  test: {
    environment: 'node',
    globals: true,
    setupFiles: [path.resolve(projectRoot, 'vitest.setup.ts')],
    include: ['__tests__/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'json-summary'],
      exclude: ['node_modules/', '.next/', '__tests__/', 'vitest.*'],
      thresholds: {
        branches: 40,
        functions: 40,
        lines: 40,
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(projectRoot, 'src'),
    },
  },
})
