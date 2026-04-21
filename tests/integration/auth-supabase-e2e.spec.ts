import { test, expect } from '@playwright/test'

/**
 * Full Supabase email/password flow — requires real test user in Supabase.
 * Set E2E_SUPABASE_EMAIL and E2E_SUPABASE_PASSWORD in env (e.g. .env.local not loaded by Playwright — export in shell or use dotenv-cli).
 *
 * Skipped in CI unless credentials are provided.
 */

const email = process.env.E2E_SUPABASE_EMAIL
const password = process.env.E2E_SUPABASE_PASSWORD
const hasCreds = Boolean(email && password)

test.describe('Supabase login (email/password)', () => {
  test.skip(!hasCreds, 'Set E2E_SUPABASE_EMAIL and E2E_SUPABASE_PASSWORD')

  test('successful login reaches dashboard', async ({ page, context }) => {
    await context.clearCookies()
    await page.goto('/login')
    await page.getByLabel(/email/i).fill(email!)
    await page.getByLabel(/password/i).fill(password!)
    await page.getByRole('button', { name: /sign in/i }).click()
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 })
  })
})

test.describe('Session: inactive user (manual setup)', () => {
  const inactiveEmail = process.env.E2E_INACTIVE_EMAIL
  const inactivePassword = process.env.E2E_INACTIVE_PASSWORD
  const hasInactive = Boolean(inactiveEmail && inactivePassword)

  test('inactive profile stays on or returns to login', async ({
    page,
    context,
  }) => {
    test.skip(!hasInactive, 'Set E2E_INACTIVE_EMAIL and E2E_INACTIVE_PASSWORD')
    await context.clearCookies()
    await page.goto('/login')
    await page.getByLabel(/email/i).fill(inactiveEmail!)
    await page.getByLabel(/password/i).fill(inactivePassword!)
    await page.getByRole('button', { name: /sign in/i }).click()
    await expect(page).toHaveURL(/\/login/, { timeout: 20_000 })
  })
})
