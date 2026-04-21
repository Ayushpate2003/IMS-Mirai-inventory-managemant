import { test, expect } from '@playwright/test'

/**
 * Keycloak SSO — requires working Keycloak + Google (or IdP) in dev.
 * Set E2E_RUN_KEYCLOAK=1 to enable; otherwise skipped.
 *
 * Manual token-expiry check:
 * 1. Log in via Google in the app
 * 2. Wait past access token TTL (or revoke in Keycloak)
 * 3. Navigate — expect redirect to /login or refresh via updateToken (app behaviour)
 */

const runKc = process.env.E2E_RUN_KEYCLOAK === '1'

test.describe('Keycloak Google button', () => {
  test.skip(!runKc, 'Set E2E_RUN_KEYCLOAK=1 and configure Keycloak locally')

  test('Google button is present on login page', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByRole('button', { name: /google/i })).toBeVisible()
  })
})
