import { test, expect } from '@playwright/test'

/**
 * Server-side auth API contracts (no browser session required).
 */

test.describe('POST /api/auth/keycloak-check', () => {
  test('returns 401 without Authorization header', async ({ request }) => {
    const res = await request.post('/api/auth/keycloak-check', {
      data: {},
    })
    expect(res.status()).toBe(401)
  })

  test('returns 401 with malformed Authorization', async ({ request }) => {
    const res = await request.post('/api/auth/keycloak-check', {
      headers: { Authorization: 'NotBearer x' },
    })
    expect(res.status()).toBe(401)
  })

  test('returns 401 with invalid JWT', async ({ request }) => {
    const res = await request.post('/api/auth/keycloak-check', {
      headers: {
        Authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.invalid',
      },
    })
    expect(res.status()).toBe(401)
  })
})

test.describe('POST /api/auth/set-kc-cookie', () => {
  test('returns 400 or 401 without valid token body', async ({ request }) => {
    const res = await request.post('/api/auth/set-kc-cookie', {
      data: {},
      headers: { 'Content-Type': 'application/json' },
    })
    expect([400, 401]).toContain(res.status())
  })
})

test.describe('POST /api/auth/clear-kc-cookie', () => {
  test('returns success', async ({ request }) => {
    const res = await request.post('/api/auth/clear-kc-cookie')
    expect(res.ok()).toBeTruthy()
    const body = await res.json()
    expect(body).toMatchObject({ success: true })
  })
})
