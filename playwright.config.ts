import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
export default defineConfig({
  testDir: 'tests/browser',
  workers: 1,
  timeout: 120000,
  expect: { timeout: 15000 },
  reporter: [['dot'], ['json', { outputFile: 'test-results/results.json' }]],
  use: {
    baseURL: 'http://127.0.0.1:4174',
    viewport: { width: 960, height: 600 },
    launchOptions: {
      executablePath:
        process.env.CHROMIUM_PATH ||
        (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
      channel: process.platform === 'win32' && !process.env.CHROMIUM_PATH ? 'chrome' : undefined,
      args: process.platform === 'win32' ? [] : ['--enable-unsafe-swiftshader'],
    },
  },
  // Windows sandboxing can deny process-tree termination. Keep the preview
  // in the Playwright process so teardown closes only its own listener.
  globalSetup: process.platform === 'win32' ? './tests/preview.ts' : undefined,
  webServer:
    process.platform === 'win32'
      ? undefined
      : {
          reuseExistingServer: true,
          command: 'npm run preview -- --host 127.0.0.1 --port 4174 --strictPort',
          port: 4174,
        },
})
