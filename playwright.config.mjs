import { defineConfig } from '@playwright/test';

const baseURL = process.env.PW_BASE_URL || 'http://127.0.0.1:4173';
export default defineConfig({
  testDir: './tests/browser',
  outputDir: '.private/browser/results',
  timeout: 45000,
  expect: { timeout: 10000 },
  workers: 2,
  reporter: [['list'], ['json', { outputFile: '.private/browser/results.json' }]],
  use: {
    baseURL, channel: 'chrome', headless: true,
    locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce',
    trace: 'retain-on-failure', screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 1000 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } },
  ],
});
