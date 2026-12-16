import { defineConfig } from '@playwright/test'
const baseURL = 'http://127.0.0.1:4318/StackShot/'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/web.spec.ts',
  workers: 1,
  timeout: 60000,
  reporter: 'list',
  use: {
    baseURL,
    actionTimeout: 8500,
    viewport: { width: 1366, height: 850 },
    launchOptions: { executablePath: process.env.STACKSHOT_CHROMIUM || undefined },
  },
  webServer: {
    command: 'npm run preview:web',
    url: baseURL,
    reuseExistingServer: false,
    timeout: 25000,
  },
})
