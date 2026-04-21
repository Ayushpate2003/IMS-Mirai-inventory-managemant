import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { verifyKeycloakAccessToken } from '@/lib/auth/keycloak-jwt'

export async function POST(request: Request) {
  let body: { token?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const token = body.token
  if (!token || typeof token !== 'string') {
    return NextResponse.json({ error: 'Missing token' }, { status: 400 })
  }

  const payload = await verifyKeycloakAccessToken(token)
  if (!payload) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
  }

  const exp = typeof payload.exp === 'number' ? payload.exp : null
  const maxAge = exp
    ? Math.max(0, exp - Math.floor(Date.now() / 1000))
    : 3600

  const secure =
    process.env.NODE_ENV === 'production' ||
    request.headers.get('x-forwarded-proto') === 'https'

  const cookieStore = await cookies()
  cookieStore.set('kc_token', token, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge,
  })

  return NextResponse.json({ success: true })
}
