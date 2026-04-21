export const getKeycloakConfig = () => {
  const url = process.env.NEXT_PUBLIC_KEYCLOAK_URL
  const realm = process.env.NEXT_PUBLIC_KEYCLOAK_REALM
  const clientId = process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID

  const isConfigured = Boolean(url && realm && clientId)

  return {
    url,
    realm,
    clientId,
    isConfigured,
  }
}

/** Must match the Identity Provider alias in Keycloak (Identity Providers → Google → Alias). */
export const getGoogleIdpHint = () =>
  process.env.NEXT_PUBLIC_KEYCLOAK_GOOGLE_IDP_ALIAS || 'google'
