-- IMPORTANT:
-- Run `.mds/invites_keycloak_onboarding_phase1_enum.sql` first, then run this file.
-- Postgres requires enum ADD VALUE to be committed before using that value.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    WHERE t.typname = 'user_role' AND e.enumlabel = 'user'
  ) THEN
    RAISE EXCEPTION 'Missing enum value user in public.user_role. Run phase1 migration first.';
  END IF;
END $$;

-- 2) New invite table used by Keycloak invite-only onboarding.
CREATE TABLE IF NOT EXISTS public.invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  role public.user_role NOT NULL DEFAULT 'user',
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ NULL,
  sent_by_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invites_email ON public.invites (email);
CREATE INDEX IF NOT EXISTS idx_invites_expires_at ON public.invites (expires_at);

-- 3) One-time backfill from legacy invite_tokens table (if present).
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'invite_tokens'
  ) THEN
    INSERT INTO public.invites (id, email, token, role, expires_at, used_at, sent_by_id, created_at)
    SELECT
      it.id,
      it.email,
      it.token_hash,
      CASE WHEN it.role = 'admin' THEN 'admin'::public.user_role ELSE 'user'::public.user_role END,
      it.expires_at,
      it.used_at,
      it.sent_by_id,
      it.created_at
    FROM public.invite_tokens it
    ON CONFLICT (id) DO NOTHING;
  END IF;
END $$;
