import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { hashToken, isTokenExpired } from '@/lib/tokens'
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
      .select('id, used_at, expires_at')
      .eq('token', tokenHash)
      .maybeSingle()
    // #region agent log
    console.log('[DBG-dc41a6][H7] invite pending lookup', {
      inviteFound: Boolean(invite),
      alreadyUsed: Boolean(invite?.used_at),
      isExpired: invite ? isTokenExpired(invite.expires_at) : false,
    })
    // #endregion
    // #region agent log
    fetch('http://127.0.0.1:7334/ingest/3c9b77ef-0988-4497-a895-367347562e0a',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'dc41a6'},body:JSON.stringify({sessionId:'dc41a6',runId:'pre-fix',hypothesisId:'H5',location:'app/api/invite/pending/route.ts:21',message:'invite pending token bind lookup result',data:{inviteFound:Boolean(invite),alreadyUsed:Boolean(invite?.used_at),isExpired:Boolean(invite ? isTokenExpired(invite.expires_at) : false)},timestamp:Date.now()})}).catch(()=>{});
    // #endregion

    if (!invite) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 404 })
    }
    if (invite.used_at) {
      return NextResponse.json({ error: 'Token already used' }, { status: 400 })
    }
    if (isTokenExpired(invite.expires_at)) {
      return NextResponse.json({ error: 'Token expired' }, { status: 400 })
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
      maxAge: 60 * 15,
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
