import { createClient } from '@supabase/supabase-js'

// WARNING: This client bypasses RLS. Only use in Server Actions or API routes
// that have been manually verified for authorization.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
)
