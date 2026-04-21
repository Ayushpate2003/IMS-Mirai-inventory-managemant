#!/usr/bin/env node
/**
 * Minimal auth API smoke checks (no Playwright).
 * Run with app up: `node scripts/auth-api-smoke.mjs`
 * Optional: BASE_URL=http://localhost:3000
 */
const base = process.env.BASE_URL || 'http://localhost:3000'

async function main() {
  const checks = [
    {
      name: 'keycloak-check rejects missing auth',
      fn: async () => {
        const res = await fetch(`${base}/api/auth/keycloak-check`, {
          method: 'POST',
        })
        return res.status === 401
      },
    },
    {
      name: 'keycloak-check rejects bad JWT',
      fn: async () => {
        const res = await fetch(`${base}/api/auth/keycloak-check`, {
          method: 'POST',
          headers: {
            Authorization: 'Bearer invalid',
          },
        })
        return res.status === 401
      },
    },
    {
      name: 'set-kc-cookie rejects empty body',
      fn: async () => {
        const res = await fetch(`${base}/api/auth/set-kc-cookie`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{}',
        })
        return [400, 401].includes(res.status)
      },
    },
    {
      name: 'clear-kc-cookie succeeds',
      fn: async () => {
        const res = await fetch(`${base}/api/auth/clear-kc-cookie`, {
          method: 'POST',
        })
        const j = await res.json()
        return res.ok && j.success === true
      },
    },
  ]

  let failed = 0
  for (const { name, fn } of checks) {
    try {
      const ok = await fn()
      console.log(ok ? `✓ ${name}` : `✗ ${name}`)
      if (!ok) failed++
    } catch (e) {
      console.error(`✗ ${name}`, e)
      failed++
    }
  }
  process.exit(failed ? 1 : 0)
}

main()
