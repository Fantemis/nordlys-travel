import { defineConfig, devices } from '@playwright/test';
const ci = Boolean(process.env.CI);
const baseURL = 'http://127.0.0.1:4173/nordlys/';
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  workers: ci ? 2 : 2,
  timeout: 30_000,
  globalTimeout: 180_000,
  expect: { timeout: 7_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL, reducedMotion: 'reduce', trace: 'retain-on-failure', screenshot: 'only-on-failure', video: 'retain-on-failure', acceptDownloads: true },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } },
  ],
  webServer: { command: 'npm run serve', url: baseURL, reuseExistingServer: !ci, timeout: 30_000 }
});
