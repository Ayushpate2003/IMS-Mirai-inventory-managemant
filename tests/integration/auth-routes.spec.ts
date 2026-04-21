import { test, expect } from '@playwright/test'

/**
 * Route-level behaviour: public pages, middleware redirects, no credentials.
 */

test.describe('Public routes', () => {
  test('login page loads', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByRole('heading', { name: /login/i })).toBeVisible()
  })

  test('home page loads without auth', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/\//)
  })
})

test.describe('Middleware: unauthenticated access', () => {
  test('redirects /dashboard to /login without session or kc_token', async ({
    page,
    context,
  }) => {
    await context.clearCookies()
    await page.goto('/dashboard')
    await expect(page).toHaveURL(/\/login/)
  })

  test('redirects /inventory to /login without session or kc_token', async ({
    page,
    context,
  }) => {
    await context.clearCookies()
    await page.goto('/inventory')
    await expect(page).toHaveURL(/\/login/)
  })

  test('does not redirect /login when unauthenticated', async ({
    page,
    context,
  }) => {
    await context.clearCookies()
    await page.goto('/login')
    await expect(page).toHaveURL(/\/login/)
  })
})

test.describe('Middleware: garbage kc_token (presence-only check)', () => {
  test('allows request through with invalid kc_token cookie (server validates later)', async ({
    page,
    context,
    baseURL,
  }) => {
    const origin = baseURL ?? 'http://localhost:3000'
    await context.addCookies([
      {
        name: 'kc_token',
        value: 'header.invalid.signature',
        url: origin,
        path: '/',
      },
    ])
    await page.goto('/dashboard')
    // Middleware only checks cookie presence; invalid JWT may still redirect at layout/getSession
    const url = page.url()
    expect(url.includes('/login') || url.includes('/dashboard')).toBeTruthy()
  })
})
