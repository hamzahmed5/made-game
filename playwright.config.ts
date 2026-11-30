import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: 'list',
  timeout: 60000,
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    actionTimeout: 15000,
  },
  projects: [
    {
      name: 'chromium-desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 1080 } },
    },
    {
      name: 'chromium-tablet-portrait',
      use: { ...devices['iPad Pro'], viewport: { width: 1024, height: 1366 } },
    },
    {
      name: 'chromium-mobile-portrait',
      use: { ...devices['Pixel 5'], viewport: { width: 393, height: 851 } },
    },
    {
      name: 'chromium-mobile-landscape',
      use: { ...devices['Pixel 5 landscape'], viewport: { width: 851, height: 393 } },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
});
