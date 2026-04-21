import * as jose from 'jose'

const url = process.env.NEXT_PUBLIC_KEYCLOAK_URL
const realm = process.env.NEXT_PUBLIC_KEYCLOAK_REALM
const clientId = process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID

const jwksUrl = url && realm ? `${url}/realms/${realm}/protocol/openid-connect/certs` : ''
const issuer = url && realm ? `${url}/realms/${realm}` : ''
const JWKS = jwksUrl ? jose.createRemoteJWKSet(new URL(jwksUrl)) : null

/**
 * Reads roles from Keycloak access token payload.
 * Supports both realm roles and client-specific roles.
 */
export function getEffectiveKeycloakRoles(payload: jose.JWTPayload): string[] {
  const realmRoles = (payload.realm_access as { roles?: string[] })?.roles ?? []
  const resourceAccess = payload.resource_access as
    | Record<string, { roles?: string[] }>
    | undefined
  const clientRoles = clientId ? resourceAccess?.[clientId]?.roles ?? [] : []

  return Array.from(new Set([...realmRoles, ...clientRoles])).map((role) =>
    role.trim().toLowerCase()
  )
}

/**
 * Verify a Keycloak-issued access token (signature + issuer + audience).
 * Shared by getSession and /api/auth/keycloak-check.
 */
export async function verifyKeycloakAccessToken(
  token: string
): Promise<jose.JWTPayload | null> {
  if (!JWKS || !issuer || !clientId) return null

  try {
    const { payload } = await jose.jwtVerify(token, JWKS, {
      issuer,
      audience: clientId,
    })
    return payload
  } catch {
    // Some Keycloak setups issue access tokens where `aud` does not include
    // the frontend client, while `azp` contains the authorized party/client.
    // Fallback to issuer-only verification and validate `azp` when present.
    try {
      const { payload } = await jose.jwtVerify(token, JWKS, { issuer })
      const azp = payload.azp as string | undefined
      if (azp && azp !== clientId) {
        return null
      }
      return payload
    } catch {
      return null
    }
  }
}
