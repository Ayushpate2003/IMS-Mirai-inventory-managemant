import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { hashToken } from '@/lib/tokens'
import { supabaseAdmin } from '@/lib/supabase/admin'

const PENDING_INVITE_COOKIE = 'pending_invite_token'

export async function POST(request: Request) {
  try {
    const { token } = await request.json()
    if (!token || typeof token !== 'string') {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 })
    }

    const tokenHash = hashToken(token)
    const { data: invite } = await supabaseAdmin
      .from('invites')
      .select('id')
      .eq('token', tokenHash)
      .is('used_at', null)
      .gt('expires_at', new Date().toISOString())
      .maybeSingle()
    console.log('[InvitePending] validated token before cookie set', {
      inviteFound: Boolean(invite),
    })

    if (!invite) {
      return NextResponse.json({ error: 'invalid_token' }, { status: 400 })
    }

    const secure =
      process.env.NODE_ENV === 'production' ||
      request.headers.get('x-forwarded-proto') === 'https'

    const cookieStore = await cookies()
    cookieStore.set(PENDING_INVITE_COOKIE, token, {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/',
      // Keep in sync with invite token lifetime (72h) to avoid false "invite_required"
      // when user completes first login later.
      maxAge: 60 * 60 * 72,
    })

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }
}

export async function DELETE() {
  const cookieStore = await cookies()
  cookieStore.delete(PENDING_INVITE_COOKIE)
  return NextResponse.json({ success: true })
}
