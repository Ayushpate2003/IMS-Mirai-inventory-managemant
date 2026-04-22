import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { inviteSchema } from '@/lib/validators/invite'
import { generateInviteToken } from '@/lib/tokens'
import { sendInviteEmail } from '@/lib/mailer'
import { verifyKeycloakAccessToken } from '@/lib/auth/keycloak-jwt'
import { cookies } from 'next/headers'

/**
 * POST /api/invite
 * Admin sends an invite to a new member.
 */
export async function POST(request: Request) {
  try {
    const cookieStore = await cookies()
    const kcToken = cookieStore.get('kc_token')?.value
    if (!kcToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const payload = await verifyKeycloakAccessToken(kcToken)
    if (!payload) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const requesterEmail = (
      (payload.email as string) ||
      (payload.preferred_username as string)
    )?.trim().toLowerCase()

    if (!requesterEmail) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check admin role from DB profile
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('id, role, email')
      .ilike('email', requesterEmail)
      .maybeSingle()

    if (!profile || profile.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Validate request body
    const body = await request.json()
    const result = inviteSchema.safeParse({
      email: body?.email,
      role: 'user',
    })
    if (!result.success) {
      return NextResponse.json({ error: result.error.format() }, { status: 400 })
    }

    const { email, role } = result.data
    const { rawToken, tokenHash, expiresAt } = generateInviteToken()
    console.log('[InviteAPI] invite request', {
      invitedEmail: email,
      requestedRole: role,
      tokenHashPreview: tokenHash.slice(0, 12),
      expiresAt: expiresAt.toISOString(),
    })

    // Store token in DB using Admin client. The `token` column stores the hash.
    const { error: dbError } = await supabaseAdmin
      .from('invites')
      .insert({
        email,
        role,
        token: tokenHash,
        expires_at: expiresAt.toISOString(),
        sent_by_id: profile.id,
      })

    if (dbError) {
      console.error('DB Error:', dbError)
      return NextResponse.json({ error: 'Failed to create invite token' }, { status: 500 })
    }
    console.log('[InviteAPI] invite row inserted', {
      invitedEmail: email,
      tokenHashPreview: tokenHash.slice(0, 12),
    })

    // Ensure a user lifecycle record exists before first login.
    const { data: existingUserRecord } = await supabaseAdmin
      .from('users')
      .select('email')
      .ilike('email', email)
      .maybeSingle()

    const userLifecycleMutation = existingUserRecord
      ? supabaseAdmin
          .from('users')
          .update({ status: 'invited' })
          .ilike('email', email)
      : supabaseAdmin
          .from('users')
          .insert({
            email,
            role: 'user',
            status: 'invited',
          })

    const { error: userUpsertError } = await userLifecycleMutation

    if (userUpsertError) {
      console.error('User lifecycle upsert error:', userUpsertError)
      return NextResponse.json({ error: 'Failed to sync user invite state' }, { status: 500 })
    }
    console.log('[InviteAPI] user lifecycle synced', {
      invitedEmail: email,
      userStatus: 'invited',
      lifecycleAction: existingUserRecord ? 'updated' : 'created',
    })

    // Send email (non-blocking for local/dev fallback)
    try {
      await sendInviteEmail(email, rawToken)
      return NextResponse.json({ success: true })
    } catch (mailError) {
      const inviteLink = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/invite/accept?token=${rawToken}`
      console.error('Invite Email Error:', mailError)
      // Keep invite token created; allow admin to share link manually.
      return NextResponse.json({
        success: true,
        warning: 'Invite created but email could not be sent.',
        inviteLink,
      })
    }
  } catch (error) {
    console.error('Invite Error:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
