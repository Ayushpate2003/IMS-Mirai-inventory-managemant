import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'

/**
 * GET /api/auth/get-kc-id-token
 * Returns the httpOnly-stored Keycloak ID token for logout (id_token_hint).
 */
export async function GET() {
  const cookieStore = await cookies()
  const idToken = cookieStore.get('kc_id_token')?.value ?? null
  return NextResponse.json({ idToken })
}
