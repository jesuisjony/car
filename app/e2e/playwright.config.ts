import { defineConfig, devices } from '@playwright/test';

const WEB_PORT = 8082;
const WEB_BASE_URL = `http://127.0.0.1:${WEB_PORT}`;

export default defineConfig({
  testDir: './specs',
  timeout: 45_000,
  expect: {
    timeout: 10_000
  },
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list']],
  use: {
    baseURL: WEB_BASE_URL,
    trace: 'on-first-retry'
  },
  webServer: {
    command:
      'CI=1 EXPO_PUBLIC_API_URL=http://127.0.0.1:3007 bun run dev:web -- --non-interactive',
    url: WEB_BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome']
      }
    }
  ]
});
