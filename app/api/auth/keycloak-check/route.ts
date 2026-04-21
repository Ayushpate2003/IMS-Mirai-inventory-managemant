import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { getKeycloakConfig } from '@/lib/keycloak/config'
import { verifyKeycloakAccessToken } from '@/lib/auth/keycloak-jwt'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { hashToken, isTokenExpired } from '@/lib/tokens'

const PENDING_INVITE_COOKIE = 'pending_invite_token'

/**
 * Reads the Keycloak realm roles from the access token payload.
 * Keycloak puts them under: payload.realm_access.roles
 */
function getKeycloakRealmRoles(payload: Record<string, unknown>): string[] {
  const realmAccess = payload.realm_access as { roles?: string[] } | undefined
  return realmAccess?.roles ?? []
}

/**
 * Keycloak can place roles in different claims depending on mapper setup:
 * - realm_access.roles (realm roles)
 * - resource_access[clientId].roles (client roles)
 */
function getEffectiveKeycloakRoles(payload: Record<string, unknown>): string[] {
  const realmRoles = getKeycloakRealmRoles(payload)
  const config = getKeycloakConfig()
  const clientId = config.clientId
  const resourceAccess = payload.resource_access as
    | Record<string, { roles?: string[] }>
    | undefined
  const clientRoles = clientId ? resourceAccess?.[clientId]?.roles ?? [] : []

  return Array.from(new Set([...realmRoles, ...clientRoles])).map((role) =>
    role.trim().toLowerCase()
  )
}

export async function POST(req: NextRequest) {
  console.log('[KeycloakCheck] POST request received at ' + new Date().toISOString())
  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      console.error('[KeycloakCheck] Missing or invalid Authorization header')
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const token = authHeader.split(' ')[1]
    console.log('[KeycloakCheck] Verifying token...')
    const payload = await verifyKeycloakAccessToken(token)

    if (!payload) {
      console.error('[KeycloakCheck] Token verification failed')
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const { sub } = payload
    const email = (
      (payload.email as string) ||
      (payload.preferred_username as string)
    )
      ?.trim()
      .toLowerCase()

    console.log(`[KeycloakCheck] Email: ${email}, Sub: ${sub}`)

    if (!email) {
      console.error('[KeycloakCheck] No email found in payload')
      return NextResponse.json({ error: 'Email required' }, { status: 400 })
    }
    // #region agent log
    console.log('[DBG-dc41a6][H6] keycloak-check claims', {
      hasEmail: Boolean(email),
      hasSub: Boolean(sub),
    })
    // #endregion
    // #region agent log
    fetch('http://127.0.0.1:7334/ingest/3c9b77ef-0988-4497-a895-367347562e0a',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'dc41a6'},body:JSON.stringify({sessionId:'dc41a6',runId:'pre-fix',hypothesisId:'H4',location:'app/api/auth/keycloak-check/route.ts:63',message:'keycloak-check verified token claims',data:{hasEmail:Boolean(email),hasSub:Boolean(sub)},timestamp:Date.now()})}).catch(()=>{});
    // #endregion

    const kcRoles = getEffectiveKeycloakRoles(payload as Record<string, unknown>)
    let hasAdminRole = kcRoles.includes('admin')

    // Support master admin email from .env as a fallback for initial setup.
    const masterAdminEmail = process.env.KEYCLOAK_ADMIN_EMAIL?.trim().toLowerCase()
    if (masterAdminEmail && email === masterAdminEmail) {
      if (!hasAdminRole) {
        console.log(`[KeycloakCheck] Granting admin access via KEYCLOAK_ADMIN_EMAIL for: ${email}`)
        hasAdminRole = true
      }
    }

    console.log(`[KeycloakCheck] ${email} — KC roles: [${kcRoles.join(', ')}], IsAdmin: ${hasAdminRole}`)

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .ilike('email', email)
      .maybeSingle()
    // #region agent log
    console.log('[DBG-dc41a6][H6] keycloak-check profile result', {
      email,
      profileFound: Boolean(profile),
      profileRole: profile?.role ?? null,
      hasAdminRole,
    })
    // #endregion
    // #region agent log
    fetch('http://127.0.0.1:7334/ingest/3c9b77ef-0988-4497-a895-367347562e0a',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'dc41a6'},body:JSON.stringify({sessionId:'dc41a6',runId:'pre-fix',hypothesisId:'H4',location:'app/api/auth/keycloak-check/route.ts:77',message:'keycloak-check profile lookup',data:{profileFound:Boolean(profile),hasAdminRole},timestamp:Date.now()})}).catch(()=>{});
    // #endregion

    if (profile) {
      console.log(`[KeycloakCheck] Found existing profile for: ${email}, Active: ${profile.is_active}, Role: ${profile.role}`)
      if (!profile.is_active) {
        return NextResponse.json(
          { allowed: false, isAdmin: false, email, error: 'User account is deactivated' },
          { status: 403 }
        )
      }

      const expectedRole = hasAdminRole ? 'admin' : 'user'
      if (profile.role !== expectedRole) {
        await supabaseAdmin
          .from('profiles')
          .update({ role: expectedRole })
          .eq('id', profile.id)
        console.log(`[KeycloakCheck] Synced role for ${email}: ${profile.role} → ${expectedRole}`)
      }

      return NextResponse.json({
        allowed: true,
        isAdmin: expectedRole === 'admin',
        email,
        profileId: profile.id,
      })
    }

    if (hasAdminRole) {
      console.log(`[KeycloakCheck] Auto-provisioning admin profile for ${email}`)
      const { data: newProfile, error: createError } = await supabaseAdmin
        .from('profiles')
        .insert({
          id: sub,
          email,
          name: (payload.name as string) || email.split('@')[0],
          role: 'admin' as const,
          is_active: true,
        })
        .select()
        .single()

      if (createError) {
        console.error('[KeycloakCheck] Failed to create admin profile:', createError)
        return NextResponse.json({ error: 'Failed to create admin profile' }, { status: 500 })
      }

      console.log(`[KeycloakCheck] Successfully created admin profile for ${email}`)
      return NextResponse.json({ allowed: true, isAdmin: true, email, profileId: sub })
    }

    // Invite-only onboarding for non-admin users.
    const cookieStore = await cookies()
    const rawInviteToken = cookieStore.get(PENDING_INVITE_COOKIE)?.value
    // #region agent log
    console.log('[DBG-dc41a6][H7] keycloak-check invite cookie', {
      hasInviteCookie: Boolean(rawInviteToken),
    })
    // #endregion
    // #region agent log
    fetch('http://127.0.0.1:7334/ingest/3c9b77ef-0988-4497-a895-367347562e0a',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'dc41a6'},body:JSON.stringify({sessionId:'dc41a6',runId:'pre-fix',hypothesisId:'H5',location:'app/api/auth/keycloak-check/route.ts:116',message:'keycloak-check invite cookie presence for first login',data:{hasInviteCookie:Boolean(rawInviteToken),hasAdminRole},timestamp:Date.now()})}).catch(()=>{});
    // #endregion

    if (!rawInviteToken) {
      return NextResponse.json(
        { allowed: false, isAdmin: false, email, error: 'invite_required' },
        { status: 403 }
      )
    }

    const tokenHash = hashToken(rawInviteToken)
    const { data: invite } = await supabaseAdmin
      .from('invites')
      .select('*')
      .eq('token', tokenHash)
      .maybeSingle()

    if (!invite) {
      return NextResponse.json({ allowed: false, error: 'invite_invalid', email }, { status: 403 })
    }
    if (invite.used_at) {
      return NextResponse.json({ allowed: false, error: 'invite_already_used', email }, { status: 403 })
    }
    if (isTokenExpired(invite.expires_at)) {
      return NextResponse.json({ allowed: false, error: 'invite_expired', email }, { status: 403 })
    }
    if (invite.email.trim().toLowerCase() !== email) {
      return NextResponse.json({ allowed: false, error: 'invite_email_mismatch', email }, { status: 403 })
    }

    const { error: createError } = await supabaseAdmin
      .from('profiles')
      .insert({
        id: sub,
        email,
        name: (payload.name as string) || email.split('@')[0],
        role: 'user',
        is_active: true,
      })

    if (createError) {
      console.error('[KeycloakCheck] Failed to create invited user profile:', createError)
      return NextResponse.json({ error: 'Failed to create user profile' }, { status: 500 })
    }

    await supabaseAdmin
      .from('invites')
      .update({ used_at: new Date().toISOString() })
      .eq('id', invite.id)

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
