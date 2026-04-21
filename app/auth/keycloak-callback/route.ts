import { NextResponse } from 'next/server'

/**
 * Handle Keycloak redirect code.
 *
 * The keycloak-js SPA flow requires the OAuth ?code=... and ?state=... query
 * params to be present when the client JS reinitialises. Previously this
 * handler stripped them by redirecting back to /login with no search string.
 *
 * Fix: return a minimal HTML shell that still belongs to a *public* Next.js
 * route (so the server-side middleware does not redirect to /login before the
 * client can run), but forward ALL query params so keycloak-js can exchange
 * the code for tokens.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  
  // Preserve the full OAuth code + state params for keycloak-js
  const qs = searchParams.toString()
  const redirectTarget = `/login${qs ? `?${qs}` : ''}`

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Completing sign-in…</title>
        <meta charset="utf-8" />
        <script>
          // Forward the OAuth response (?code & ?state) to the /login page so
          // the keycloak-js client can complete the PKCE exchange.
          window.location.replace(${JSON.stringify(redirectTarget)});
        </script>
      </head>
      <body>
        <p style="font-family:sans-serif;text-align:center;margin-top:20vh">
          Completing sign-in&hellip;
        </p>
      </body>
    </html>
  `
  return new NextResponse(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  })
}
