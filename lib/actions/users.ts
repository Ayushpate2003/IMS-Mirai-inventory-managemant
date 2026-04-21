'use server'

import { createClient } from '@/lib/supabase/server'
import { generateInviteToken } from '@/lib/tokens'
import { sendInviteEmail } from '@/lib/mailer'
import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/auth/session'

export async function inviteUser(email: string) {
  try {
    const { user: currentUser } = await requireAdmin()
    const supabase = await createClient()

    // 1. Check if user already exists in profiles
    const { data: existingUser } = await supabase
      .from('profiles')
      .filter('email', 'eq', email.toLowerCase())
      .maybeSingle()

    if (existingUser) {
      throw new Error('User with this email already exists in the system.')
    }

    // 2. Generate token
    const { rawToken, tokenHash, expiresAt } = generateInviteToken()

    // 3. Save to DB
    const { error: dbError } = await supabase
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

    // 4. Send email
    await sendInviteEmail(email.toLowerCase(), rawToken)

    revalidatePath('/admin/users')
    return { success: true }
  } catch (error: any) {
    console.error('[Invite] Error:', error)
    return { success: false, error: error.message }
  }
}
