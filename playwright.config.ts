import { defineConfig, devices } from '@playwright/test'

/**
 * Integration tests for auth (Supabase + Keycloak cookie + middleware).
 *
 * Run: `npm run test:e2e` (starts dev server unless PLAYWRIGHT_SKIP_WEBSERVER=1)
 *
 * Optional env for full login flows:
 * - E2E_SUPABASE_EMAIL / E2E_SUPABASE_PASSWORD — email/password happy path
 */
export default defineConfig({
  testDir: './tests/integration',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: process.env.PLAYWRIGHT_SKIP_WEBSERVER
    ? undefined
    : {
        command: 'npm run dev',
        url: 'http://localhost:3000',
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
})
