import { defineConfig } from '@playwright/test'
const baseURL = 'http://127.0.0.1:4317'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/editor.spec.ts',
  workers: 1,
  timeout: 85000,
  reporter: 'list',
  use: {
    baseURL,
    actionTimeout: 8500,
    viewport: { width: 1440, height: 900 },
    launchOptions: { executablePath: process.env.STACKSHOT_CHROMIUM || undefined },
  },
  webServer: {
    command: 'node dist-server/server/index.js',
    url: baseURL + '/api/health',
    reuseExistingServer: false,
    timeout: 25000,
  },
})
