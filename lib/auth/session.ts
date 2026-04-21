import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { verifyKeycloakAccessToken } from '@/lib/auth/keycloak-jwt'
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
    redirect('/login')
  }

  const supabase = await createClient()
  const payload = await verifyKeycloakAccessToken(kcToken)
  if (!payload) {
    redirect('/login')
  }

  const email = (
    (payload.email as string) ||
    (payload.preferred_username as string)
  )?.trim().toLowerCase()

  if (!email) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .ilike('email', email)
    .maybeSingle()

  if (profile) {
    if (profile.is_active === false) {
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

  // Profiles are provisioned by /api/auth/keycloak-check only.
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
