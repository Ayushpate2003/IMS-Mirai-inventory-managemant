import crypto from 'node:crypto'

/**
 * Generates a raw UUID token and its SHA-256 hash.
 * Stores the hash in the DB, and sends the raw token to the user.
 */
export function generateInviteToken() {
  const rawToken = crypto.randomUUID()
  const tokenHash = hashToken(rawToken)
  
  // Set expiry to 72 hours from now
  const expiresAt = new Date()
  expiresAt.setHours(expiresAt.getHours() + 72)

  return { rawToken, tokenHash, expiresAt }
}

/**
 * Creates a SHA-256 hex digest of a raw token.
 */
export function hashToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

/**
 * Checks if a token is expired.
 */
export function isTokenExpired(expiresAt: string | Date) {
  return new Date(expiresAt) < new Date()
}
