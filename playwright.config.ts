import { defineConfig, devices } from '@playwright/test'

/** A pretend sync link for the password-screen tests; the tests answer its requests themselves. */
export const FAKE_SHEET_URL = 'https://sheet.example/macros/s/test/exec'

/**
 * End-to-end tests in a real browser: an Android phone (Chrome, what Emma uses), an iPhone (WebKit, like
 * Safari) and a desktop. The password screen is tested on a second copy of the app with a sync link built in.
 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: 'http://localhost:5199/',
    trace: 'retain-on-failure',
    timezoneId: 'Europe/London',
    locale: 'en-GB',
  },
  projects: [
    { name: 'android', use: { ...devices['Pixel 7'] }, testIgnore: /locked/ },
    { name: 'iphone', use: { ...devices['iPhone 14'] }, testIgnore: /locked/ },
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, testIgnore: /locked/ },
    { name: 'locked', use: { ...devices['Pixel 7'], baseURL: 'http://localhost:5198/' }, testMatch: /locked/ },
  ],
  webServer: [
    {
      command: 'npx vite --port 5199 --strictPort',
      url: 'http://localhost:5199/',
      reuseExistingServer: !process.env.CI,
      // No sync link: the app runs on its own, with no password screen.
      env: { VITE_SHEET_URL: '' },
    },
    {
      // A second dev server for the same project, so Vite's one-server check is skipped.
      command: 'npx vite --port 5198 --strictPort --bypass-lock',
      url: 'http://localhost:5198/',
      reuseExistingServer: !process.env.CI,
      env: { VITE_SHEET_URL: FAKE_SHEET_URL },
    },
  ],
})
