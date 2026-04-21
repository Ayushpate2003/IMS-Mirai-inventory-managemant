import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { hashToken, isTokenExpired } from '@/lib/tokens'

/**
 * GET /api/invite/validate?token=...
 * Validates that an invite token is valid, not used, and not expired.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const token = searchParams.get('token')
  // #region agent log
  console.log('[DBG-dc41a6][H10] invite validate called', {
    hasToken: Boolean(token),
  })
  // #endregion

  if (!token) {
    return NextResponse.json({ valid: false, error: 'Token is required' }, { status: 400 })
  }

  const tokenHash = hashToken(token)

  const { data: invite, error } = await supabaseAdmin
    .from('invites')
    .select('*')
    .eq('token', tokenHash)
    .single()

  if (error || !invite) {
    return NextResponse.json({ valid: false, error: 'Invalid token' }, { status: 404 })
  }

  if (invite.used_at) {
    return NextResponse.json({ valid: false, error: 'Token already used' }, { status: 400 })
  }

  if (isTokenExpired(invite.expires_at)) {
    return NextResponse.json({ valid: false, error: 'Token expired' }, { status: 400 })
  }

  return NextResponse.json({ valid: true, email: invite.email, role: invite.role || 'user' })
}
