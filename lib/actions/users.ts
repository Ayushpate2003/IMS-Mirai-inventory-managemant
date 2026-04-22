'use server'

import { generateInviteToken } from '@/lib/tokens'
import { sendInviteEmail } from '@/lib/mailer'
import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/auth/session'
import { supabaseAdmin } from '@/lib/supabase/admin'

export async function inviteUser(email: string) {
  try {
    const { profile: currentUser } = await requireAdmin()

    // 1. Check if user already exists in profiles
    const { data: existingUser } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('email', email.toLowerCase())
      .maybeSingle()

    if (existingUser) {
      throw new Error('User with this email already exists in the system.')
    }

    // 2. Generate token
    const { rawToken, tokenHash, expiresAt } = generateInviteToken()

    // 3. Save to DB
    const { error: dbError } = await supabaseAdmin
      .from('invites')
      .insert({
        email: email.toLowerCase(),
        token: tokenHash,
        expires_at: expiresAt.toISOString(),
        sent_by_id: currentUser.id,
      })

    if (dbError) {
      console.error('[Invite] DB error:', dbError)
      throw new Error('Failed to create invite token in database.')
    }

    // Ensure user record exists before first Keycloak login.
    const normalizedEmail = email.toLowerCase()
    const { data: existingUserRecord } = await supabaseAdmin
      .from('users')
      .select('email')
      .ilike('email', normalizedEmail)
      .maybeSingle()

    const lifecycleMutation = existingUserRecord
      ? supabaseAdmin
          .from('users')
          .update({ status: 'invited' })
          .ilike('email', normalizedEmail)
      : supabaseAdmin
          .from('users')
          .insert({
            email: normalizedEmail,
            role: 'user',
            status: 'invited',
          })

    const { error: userUpsertError } = await lifecycleMutation

    if (userUpsertError) {
      console.error('[Invite] User lifecycle upsert error:', userUpsertError)
      throw new Error('Failed to sync user invite state.')
    }

    // 4. Send email (fallback to manual link on mail failure)
    try {
      await sendInviteEmail(email.toLowerCase(), rawToken)
      revalidatePath('/admin/users')
      return { success: true }
    } catch (mailError: any) {
      const inviteLink = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/invite/accept?token=${rawToken}`
      console.error('[Invite] Email error:', mailError)
      revalidatePath('/admin/users')
      return {
        success: true,
        warning: 'Invite created but email could not be sent.',
        inviteLink,
      }
    }
  } catch (error: any) {
    console.error('[Invite] Error:', error)
    return { success: false, error: error.message }
  }
}
