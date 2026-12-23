import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
export default defineConfig({
  testDir: 'tests/browser',
  workers: 1,
  timeout: 120000,
  expect: { timeout: 15000 },
  reporter: [['dot'], ['json', { outputFile: 'test-results/results.json' }]],
  use: {
    baseURL: 'http://localhost:4174',
    viewport: { width: 960, height: 600 },
    launchOptions: {
      executablePath:
        process.env.CHROMIUM_PATH ||
        (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
      args: ['--enable-unsafe-swiftshader'],
    },
  },
  webServer: {
    reuseExistingServer: true,
    command: 'npm run preview -- --host localhost --port 4174 --strictPort',
    port: 4174,
  },
})
