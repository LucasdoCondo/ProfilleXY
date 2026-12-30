import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    name: 'dashboard-main',
    environment: 'node',
    fakeTimers: true,
    globals: true,
    cache: ['src', 'tests'],
    coverage: {
      reporter: ['text', 'json', 'html'],
      threshold: {
        global: 80,
        branches: 80,
        functions: 80,
        lines: 80
      }
    }
  },
  resolver: {
    alias: {
      '@/*': ['src/*'],
      '@tests/*': ['tests/*']
    }
  }
}