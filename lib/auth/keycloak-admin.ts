/**
 * Admin allowlist for Keycloak SSO. Prefer server-only KEYCLOAK_ADMIN_EMAIL in
 * production so the address is not embedded in the client bundle.
 */
export function getKeycloakAdminEmail(): string | undefined {
  const raw =
    process.env.KEYCLOAK_ADMIN_EMAIL || process.env.NEXT_PUBLIC_KEYCLOAK_ADMIN_EMAIL
  const normalized = raw?.trim().toLowerCase()
  return normalized || undefined
}

export function isAllowedAdminEmail(email?: string | null): boolean {
  const adminEmail = getKeycloakAdminEmail()
  const normalizedEmail = email?.trim().toLowerCase()
  return Boolean(adminEmail && normalizedEmail && normalizedEmail === adminEmail)
}
