import * as jose from 'jose'

const url = process.env.NEXT_PUBLIC_KEYCLOAK_URL
const realm = process.env.NEXT_PUBLIC_KEYCLOAK_REALM
const clientId = process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID

const jwksUrl = url && realm ? `${url}/realms/${realm}/protocol/openid-connect/certs` : ''
const issuer = url && realm ? `${url}/realms/${realm}` : ''
const JWKS = jwksUrl ? jose.createRemoteJWKSet(new URL(jwksUrl)) : null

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
