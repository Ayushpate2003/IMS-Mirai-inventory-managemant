import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'

const COOKIE = 'kc_id_token'

/**
 * POST /api/auth/set-kc-id-token
 * Stores the Keycloak ID token in a secure httpOnly cookie.
 * Used for logout (OIDC RP-Initiated Logout requires id_token_hint).
 */
export async function POST(request: Request) {
  const { idToken } = await request.json()
  if (!idToken || typeof idToken !== 'string') {
    return NextResponse.json({ error: 'idToken required' }, { status: 400 })
  }

  const secure =
    process.env.NODE_ENV === 'production' ||
    request.headers.get('x-forwarded-proto') === 'https'

  const cookieStore = await cookies()
  cookieStore.set(COOKIE, idToken, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    // ID token lifespan in Keycloak is typically short; 1 hour is safe.
    maxAge: 60 * 60,
  })

  return NextResponse.json({ success: true })
}

/**
 * GET /api/auth/get-kc-id-token
 * Returns the stored ID token for logout flows.
 */
export async function GET() {
  const cookieStore = await cookies()
  const idToken = cookieStore.get(COOKIE)?.value ?? null
  return NextResponse.json({ idToken })
}

/**
 * DELETE /api/auth/set-kc-id-token (used during logout cleanup)
 */
export async function DELETE() {
  const cookieStore = await cookies()
  cookieStore.delete(COOKIE)
  return NextResponse.json({ success: true })
}
