import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { hashToken } from '@/lib/tokens'
import { verifyKeycloakAccessToken } from '@/lib/auth/keycloak-jwt'
import { cookies } from 'next/headers'

/**
 * POST /api/invite/consume
 * Marks an invite token as used after successful signup.
 */
export async function POST(request: Request) {
  try {
    const cookieStore = await cookies()
    const kcToken = cookieStore.get('kc_token')?.value
    const pendingInviteToken = cookieStore.get('pending_invite_token')?.value

    if (!kcToken || !pendingInviteToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const payload = await verifyKeycloakAccessToken(kcToken)
    const email = (
      (payload?.email as string) ||
      (payload?.preferred_username as string)
    )?.trim().toLowerCase()
    if (!email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const tokenHash = hashToken(pendingInviteToken)

    // Mark as used only if still valid and belongs to the same email
    const { data, error } = await supabaseAdmin
      .from('invites')
      .update({ used_at: new Date().toISOString() })
      .eq('token', tokenHash)
      .ilike('email', email)
      .is('used_at', null)
      .gt('expires_at', new Date().toISOString())
      .select('id')
      .maybeSingle()

    if (error || !data) {
      return NextResponse.json({ error: 'Failed to consume token' }, { status: 500 })
    }

    await supabaseAdmin
      .from('users')
      .upsert(
        {
          email,
          role: 'user',
          status: 'active',
          last_login_at: new Date().toISOString(),
        },
        { onConflict: 'email' }
      )

    cookieStore.delete('pending_invite_token')
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
