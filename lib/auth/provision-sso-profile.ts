import { randomBytes } from 'crypto'
import { supabaseAdmin } from '@/lib/supabase/admin'
import type { Database } from '@/lib/supabase/database.types'

type UserRole = Database['public']['Enums']['user_role']

/**
 * Ensures `auth.users` + `profiles` exist for a verified SSO email.
 * Idempotent: safe if profile already exists (race-friendly upsert).
 */
export async function ensureSsoProfile(
  email: string,
  displayName: string,
  role: UserRole
): Promise<boolean> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return false
  }

  const { data: existing } = await supabaseAdmin
    .from('profiles')
    .select('id')
    .eq('email', email)
    .maybeSingle()

  if (existing) {
    return true
  }

  const password = randomBytes(32).toString('base64url')
  const { data: created, error: createErr } =
    await supabaseAdmin.auth.admin.createUser({
      email,
      email_confirm: true,
      password,
      user_metadata: {
        name: displayName,
        provider: 'keycloak',
      },
    })

  let userId: string | undefined = created?.user?.id

  if (!userId && createErr) {
    const msg = createErr.message ?? ''
    if (!/already|registered|exists/i.test(msg)) {
      console.error('[ensureSsoProfile] createUser', createErr)
      return false
    }
    const { data: list, error: listErr } =
      await supabaseAdmin.auth.admin.listUsers({ perPage: 200 })
    if (listErr) {
      console.error('[ensureSsoProfile] listUsers', listErr)
      return false
    }
    userId = list.users.find(
      (u) => u.email?.toLowerCase() === email.toLowerCase()
    )?.id
  }

  if (!userId) {
    return false
  }

  const { error: upsertErr } = await supabaseAdmin.from('profiles').upsert(
    {
      id: userId,
      email,
      name: displayName || email.split('@')[0] || 'User',
      role,
      is_active: true,
    },
    { onConflict: 'id' }
  )

  if (upsertErr) {
    console.error('[ensureSsoProfile] profiles upsert', upsertErr)
    return false
  }

  return true
}
