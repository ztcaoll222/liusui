import { defineConfig } from '@playwright/test'

const baseURL = process.env.TEST_URL || 'http://127.0.0.1:4217/'
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 2,
  retries: 0,
  reporter: 'line',
  timeout: 30_000,
  use: {
    baseURL,
    locale: 'zh-CN',
    timezoneId: 'America/Los_Angeles',
    viewport: { width: 1440, height: 980 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', launchOptions: { executablePath: process.env.CHROMIUM_PATH } } },
    { name: 'webkit', use: { browserName: 'webkit', launchOptions: { executablePath: process.env.WEBKIT_PATH },
      isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } } },
    { name: 'firefox', use: { browserName: 'firefox', launchOptions: { executablePath: process.env.FIREFOX_PATH },
      viewport: { width: 1024, height: 800 } } },
  ],
  webServer: process.env.TEST_URL ? undefined : {
    command: 'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4217 --strictPort',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
})
