import { createClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
import { verifyKeycloakAccessToken } from '@/lib/auth/keycloak-jwt'

type AuditAction = 
  | 'CREATE_PRODUCT' 
  | 'UPDATE_PRODUCT' 
  | 'DELETE_PRODUCT' 
  | 'UPDATE_ROLE' 
  | 'INVITE_USER' 
  | 'APPROVE_REQUEST' 
  | 'REJECT_REQUEST'
  | 'CREATE_CATEGORY'
  | 'UPDATE_CATEGORY'
  | 'DELETE_CATEGORY'

interface AuditParams {
  action: AuditAction
  entityType: 'product' | 'profile' | 'category' | 'invite' | 'request'
  entityId: string
  metadata?: any
}

/**
 * Records an entry in the audit_logs table.
 * Should be called after any sensitive administrative action.
 */
export async function logAudit({ action, entityType, entityId, metadata }: AuditParams) {
  try {
    const supabase = await createClient()
    const cookieStore = await cookies()
    const kcToken = cookieStore.get('kc_token')?.value
    let actorId: string | null = null

    if (kcToken) {
      const payload = await verifyKeycloakAccessToken(kcToken)
      const email = (
        (payload?.email as string) ||
        (payload?.preferred_username as string)
      )?.trim().toLowerCase()
      if (email) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('id')
          .eq('email', email)
          .maybeSingle()
        actorId = profile?.id ?? null
      }
    }
    
    // We use the service role client if we want to ensure logs are written 
    // even if the user RLS is tricky, but here we can try with the user client.
    // If user is null (system action), we might need a separate service client.
    
    const { error } = await supabase
      .from('audit_logs')
      .insert({
        actor_id: actorId,
        action,
        entity_type: entityType,
        entity_id: entityId,
        metadata
      })

    if (error) {
      console.error('Audit Log Error:', error)
    }
  } catch (err) {
    console.error('Failed to write audit log:', err)
  }
}
