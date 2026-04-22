type KeycloakTokenLike = {
  realm_access?: {
    roles?: string[]
  }
  resource_access?: Record<string, { roles?: string[] }>
}

export function mapKeycloakRolesToAppRole(token: any): 'admin' | 'user' {
  const payload = (token || {}) as KeycloakTokenLike
  const realmRoles = payload.realm_access?.roles || []
  const clientId =
    process.env.KEYCLOAK_CLIENT_ID || process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID || ''
  const clientRoles = clientId ? payload.resource_access?.[clientId]?.roles || [] : []
  const allRoles = [...realmRoles, ...clientRoles].map((role) =>
    String(role).trim().toLowerCase()
  )

  if (allRoles.includes('admin')) return 'admin'

  return 'user'
}
