import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { verifyKeycloakAccessToken } from '@/lib/auth/keycloak-jwt'
import { mapKeycloakRolesToAppRole } from '@/lib/auth/role-map'
import { supabaseAdmin } from '@/lib/supabase/admin'
import type { Database } from '@/lib/supabase/database.types'

type ProfileRow = Database['public']['Tables']['profiles']['Row']

/**
 * Server-side helper to get the current user and their profile.
 * Redirects to login if not authenticated.
 * Keycloak is the only accepted auth source.
 *
 * Memoized via React cache to prevent redundant DB/Auth roundtrips
 * in a single request.
 */
export const getSession = cache(async () => {
  const cookieStore = await cookies()
  const kcToken = cookieStore.get('kc_token')?.value

  if (!kcToken) {
    console.log('[getSession] No kc_token found, redirecting to /login')
    redirect('/login')
  }

  const supabase = await createClient()
  const payload = await verifyKeycloakAccessToken(kcToken)
  if (!payload) {
    console.log('[getSession] Token verification failed, redirecting to /login')
    redirect('/login')
  }

  const email = (
    (payload.email as string) ||
    (payload.preferred_username as string)
  )?.trim().toLowerCase()

  if (!email) {
    console.log('[getSession] No email in payload, redirecting to /login')
    redirect('/login')
  }

  const { data: profile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .select('*')
    .ilike('email', email)
    .maybeSingle()

  if (profileError) {
    console.error('[getSession] Supabase profile error:', profileError)
  }

  if (profile) {
    if (profile.is_active === false) {
      console.log(`[getSession] Profile deactivated for ${email}, redirecting to /login`)
      redirect('/login')
    }
    return {
      user: {
        id: profile.id,
        email: profile.email,
        user_metadata: { name: profile.name },
      },
      profile,
    }
  }

  // --- AUTO-PROVISION ADMINS OR SYSTEM USERS ---
  const mappedRole = mapKeycloakRolesToAppRole(payload)
  const isKcAdmin = mappedRole === 'admin'
  const masterAdminEmail = process.env.KEYCLOAK_ADMIN_EMAIL?.trim().toLowerCase()
  const isMasterAdmin = masterAdminEmail && email === masterAdminEmail

  if (isKcAdmin || isMasterAdmin) {
    console.log(`[getSession] No profile found for admin ${email}, auto-provisioning...`)
    const { sub } = payload
    const { data: newProfile, error: createError } = await supabaseAdmin
      .from('profiles')
      .insert({
        id: sub as string,
        email,
        name: (payload.name as string) || email.split('@')[0],
        role: 'admin',
        is_active: true,
      })
      .select()
      .single()

    if (createError) {
      console.error('[getSession] Failed to auto-provision admin profile:', createError)
      redirect('/login')
    }

    console.log(`[getSession] Successfully auto-provisioned admin profile for ${email}`)
    return {
      user: {
        id: newProfile.id,
        email: newProfile.email,
        user_metadata: { name: newProfile.name },
      },
      profile: newProfile,
    }
  }

  console.log(`[getSession] No profile found for ${email} and not an admin, redirecting to /login`)
  // Regular members are provisioned by /api/auth/keycloak-check during invite flow.
  redirect('/login')
})

/**
 * Server-side helper to require an Admin role.
 * Redirects to dashboard if not an admin.
 */
export async function requireAdmin() {
  const { profile } = await getSession()

  if (profile?.role !== 'admin') {
    redirect('/dashboard')
  }

  return { profile }
}

/**
 * Server-side helper to require inventory create access.
 * Admin and user roles are both allowed for item creation flows.
 */
export async function requireItemCreator() {
  const { profile } = await getSession()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'user')) {
    redirect('/dashboard')
  }

  return { profile }
}
