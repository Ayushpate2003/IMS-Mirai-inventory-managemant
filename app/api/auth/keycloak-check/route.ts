import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { verifyKeycloakAccessToken } from '@/lib/auth/keycloak-jwt'
import { mapKeycloakRolesToAppRole } from '@/lib/auth/role-map'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { hashToken, isTokenExpired } from '@/lib/tokens'

const PENDING_INVITE_COOKIE = 'pending_invite_token'

async function upsertLifecycleUser(params: {
  email: string
  role: 'admin' | 'user'
  status: 'active' | 'invited'
}) {
  await supabaseAdmin
    .from('users')
    .upsert(
      {
        email: params.email,
        role: params.role,
        status: params.status,
        last_login_at: params.status === 'active' ? new Date().toISOString() : null,
      },
      { onConflict: 'email' }
    )
}

async function ensureProfile(params: {
  profileId: string
  email: string
  name: string
  role: 'admin' | 'user'
  existingProfile: {
    id: string
    role: string
    name: string
    is_active: boolean
  } | null
}) {
  if (!params.existingProfile) {
    const { error } = await supabaseAdmin.from('profiles').insert({
      id: params.profileId,
      email: params.email,
      name: params.name,
      role: params.role,
      is_active: true,
    })
    return { error }
  }

  const profileUpdates: { role?: 'admin' | 'user'; name?: string } = {}
  if (params.existingProfile.role !== params.role) {
    profileUpdates.role = params.role
  }
  if (params.name && params.existingProfile.name !== params.name) {
    profileUpdates.name = params.name
  }
  if (Object.keys(profileUpdates).length > 0) {
    const { error } = await supabaseAdmin
      .from('profiles')
      .update(profileUpdates)
      .eq('id', params.existingProfile.id)
    return { error }
  }
  return { error: null }
}

async function validatePendingInvite(rawToken: string | null, email: string) {
  if (rawToken) {
    const tokenHash = hashToken(rawToken)
    const { data: invite } = await supabaseAdmin
      .from('invites')
      .select('*')
      .eq('token', tokenHash)
      .ilike('email', email)
      .maybeSingle()

    if (!invite) return { ok: false as const, error: 'invite_invalid' }
    if (invite.used_at) return { ok: false as const, error: 'invite_already_used' }
    if (isTokenExpired(invite.expires_at)) return { ok: false as const, error: 'invite_expired' }
    if (invite.email.trim().toLowerCase() !== email) {
      return { ok: false as const, error: 'invite_email_mismatch' }
    }

    return { ok: true as const, inviteId: invite.id }
  }

  // Fallback: If no token cookie, check for a pending invite by email.
  // This is safe because the email is verified by Keycloak/Google.
  // We use order/limit instead of maybeSingle to handle cases with multiple pending invites.
  const { data: invites } = await supabaseAdmin
    .from('invites')
    .select('*')
    .ilike('email', email)
    .is('used_at', null)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(1)

  const invite = invites?.[0]
  if (!invite) return { ok: false as const, error: 'invite_required' }

  return { ok: true as const, inviteId: invite.id }
}

async function consumeInviteAtomically(inviteId: string, email: string) {
  const { data } = await supabaseAdmin
    .from('invites')
    .update({ used_at: new Date().toISOString() })
    .eq('id', inviteId)
    .ilike('email', email)
    .is('used_at', null)
    .gt('expires_at', new Date().toISOString())
    .select('id')
    .maybeSingle()

  return data
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const token = authHeader.split(' ')[1]
    const payload = await verifyKeycloakAccessToken(token)

    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const { sub } = payload
    const email = (
      (payload.email as string) ||
      (payload.preferred_username as string)
    )
      ?.trim()
      .toLowerCase()
    const name = ((payload.name as string) || email?.split('@')[0] || 'User').trim()

    if (!email) {
      return NextResponse.json({ error: 'Email required' }, { status: 400 })
    }
    console.log('[KeycloakCheck] token claims', {
      email,
      sub,
      hasEmail: Boolean(email),
      hasSub: Boolean(sub),
    })

    let appRole = mapKeycloakRolesToAppRole(payload)

    // Support master admin email from .env as a fallback for initial setup.
    const masterAdminEmail = process.env.KEYCLOAK_ADMIN_EMAIL?.trim().toLowerCase()
    if (masterAdminEmail && email === masterAdminEmail) {
      appRole = 'admin'
    }

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .ilike('email', email)
      .maybeSingle()

    if (appRole === 'admin') {
      const { error: profileSyncError } = await ensureProfile({
        profileId: sub,
        email,
        name,
        role: appRole,
        existingProfile: profile
          ? { id: profile.id, role: profile.role, name: profile.name, is_active: profile.is_active }
          : null,
      })
      if (profileSyncError) {
        return NextResponse.json({ error: 'Failed to create admin profile' }, { status: 500 })
      }
      await upsertLifecycleUser({ email, role: appRole, status: 'active' })

      return NextResponse.json({ allowed: true, isAdmin: true, email, profileId: sub })
    }

    // Existing non-admin profiles can log in only when lifecycle user is active.
    const { data: userRecord } = await supabaseAdmin
      .from('users')
      .select('email, status')
      .ilike('email', email)
      .maybeSingle()

    const cookieStore = await cookies()
    const inviteTokenFromCookie = cookieStore.get(PENDING_INVITE_COOKIE)?.value
    const rawInviteToken = inviteTokenFromCookie
    console.log('[KeycloakCheck] invite cookie', {
      email,
      hasPendingInviteCookie: Boolean(inviteTokenFromCookie),
      tokenSource: inviteTokenFromCookie ? 'cookie' : 'none',
      pendingInviteTokenPreview: rawInviteToken?.slice(0, 8) ?? null,
    })

    if (profile) {
      if (!profile.is_active) {
        return NextResponse.json(
          { allowed: false, isAdmin: false, email, error: 'User account is deactivated' },
          { status: 403 }
        )
      }

      if (profile.role !== appRole) {
        await supabaseAdmin.from('profiles').update({ role: appRole }).eq('id', profile.id)
      }

      // Legacy sync: profile exists but lifecycle row missing.
      if (!userRecord) {
        await upsertLifecycleUser({ email, role: 'user', status: 'active' })
        return NextResponse.json({ allowed: true, isAdmin: false, email, profileId: profile.id })
      }

      // Already active user => no invite token required on subsequent logins.
      if (userRecord?.status === 'active') {
        const { error: profileSyncError } = await ensureProfile({
          profileId: profile.id,
          email,
          name,
          role: appRole,
          existingProfile: { id: profile.id, role: profile.role, name: profile.name, is_active: profile.is_active },
        })
        if (profileSyncError) {
          return NextResponse.json({ error: 'Failed to sync user profile' }, { status: 500 })
        }
        await upsertLifecycleUser({ email, role: appRole, status: 'active' })
        return NextResponse.json({ allowed: true, isAdmin: false, email, profileId: profile.id })
      }

      // Profile exists but lifecycle is invited/missing -> allow auto-activation via email fallback if token missing.
      const validation = await validatePendingInvite(rawInviteToken || null, email)
      console.log('[KeycloakCheck] existing profile invite validation', {
        email,
        hasToken: Boolean(rawInviteToken),
        validationOk: validation.ok,
        validationError: validation.ok ? null : validation.error,
      })
      if (!validation.ok) {
        return NextResponse.json({ allowed: false, error: validation.error, email }, { status: 403 })
      }

      const consumedInvite = await consumeInviteAtomically(validation.inviteId, email)
      if (!consumedInvite) {
        return NextResponse.json({ allowed: false, error: 'invite_already_used', email }, { status: 403 })
      }

      await upsertLifecycleUser({ email, role: appRole, status: 'active' })
      console.log('[KeycloakCheck] user activated (existing profile)', {
        email,
        userStatus: 'active',
      })

      const response = NextResponse.json({
        allowed: true,
        isAdmin: false,
        email,
        profileId: profile.id,
      })
      response.cookies.delete(PENDING_INVITE_COOKIE)
      return response
    }

    // Legacy sync: lifecycle active but profile missing, recreate profile from Keycloak.
    if (userRecord?.status === 'active') {
      const { error: profileCreateError } = await ensureProfile({
        profileId: sub,
        email,
        name,
        role: appRole,
        existingProfile: null,
      })
      if (profileCreateError) {
        return NextResponse.json({ error: 'Failed to sync missing user profile' }, { status: 500 })
      }
      await upsertLifecycleUser({ email, role: appRole, status: 'active' })
      return NextResponse.json({ allowed: true, isAdmin: false, email, profileId: sub })
    }

    // Invite-only onboarding for non-admin users. Fallback to email lookup if token cookie missing.
    const validation = await validatePendingInvite(rawInviteToken || null, email)
    console.log('[KeycloakCheck] first-login invite validation', {
      email,
      hasToken: Boolean(rawInviteToken),
      validationOk: validation.ok,
      validationError: validation.ok ? null : validation.error,
    })
    if (!validation.ok) {
      return NextResponse.json({ allowed: false, error: validation.error, email }, { status: 403 })
    }

    const { error: createError } = await ensureProfile({
      profileId: sub,
      email,
      name,
      role: appRole,
      existingProfile: null,
    })
    if (createError) {
      return NextResponse.json({ error: 'Failed to create user profile' }, { status: 500 })
    }

    const consumedInvite = await consumeInviteAtomically(validation.inviteId, email)
    if (!consumedInvite) {
      return NextResponse.json({ allowed: false, error: 'invite_already_used', email }, { status: 403 })
    }

    await upsertLifecycleUser({ email, role: appRole, status: 'active' })
    console.log('[KeycloakCheck] user activated (first login)', {
      email,
      userStatus: 'active',
    })

    const response = NextResponse.json({
      allowed: true,
      isAdmin: false,
      email,
      profileId: sub,
    })
    response.cookies.delete(PENDING_INVITE_COOKIE)
    return response
  } catch (error) {
    console.error('[KeycloakCheck] UNHANDLED ERROR:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
