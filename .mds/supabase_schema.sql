-- =============================================================
-- INVENTORY MANAGEMENT SYSTEM — Supabase Schema
-- Run this entire file in the Supabase SQL Editor
-- Project: Inventory Management System
-- =============================================================

-- =============================================================
-- 0. EXTENSIONS
-- =============================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";     -- For gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pg_trgm";      -- For fuzzy text search on product names

-- =============================================================
-- 1. ENUMS
-- =============================================================

CREATE TYPE user_role AS ENUM ('admin', 'member');

CREATE TYPE transaction_type AS ENUM (
  'take',          -- Member or admin takes item from stock
  'admin_add',     -- Admin manually adds stock
  'admin_remove',  -- Admin manually removes stock
  'return',        -- Member returns item
  'replace'        -- Member replaces item
);

CREATE TYPE alert_type AS ENUM (
  'low_stock',   -- quantity < min_threshold
  'overstock'    -- quantity > max_threshold
);

CREATE TYPE governance_type AS ENUM ('none', 'admin_approval');

CREATE TYPE request_status AS ENUM ('pending', 'approved', 'rejected', 'cancelled');

-- =============================================================
-- 2. PROFILES
-- =============================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id          UUID          PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT          NOT NULL UNIQUE,
  name        TEXT          NOT NULL DEFAULT 'New User',
  role        user_role     NOT NULL DEFAULT 'member',
  is_active   BOOLEAN       NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- =============================================================
-- 4. CATEGORIES
-- =============================================================

ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS governance_type governance_type NOT NULL DEFAULT 'none';
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS description TEXT;

-- =============================================================
-- 11. INVENTORY REQUESTS (Approval Workflow)
-- =============================================================

CREATE TABLE IF NOT EXISTS public.inventory_requests (
  id            UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id    UUID            NOT NULL REFERENCES public.products(id),
  user_id       UUID            NOT NULL REFERENCES public.profiles(id),
  quantity      INTEGER         NOT NULL CHECK (quantity > 0),
  purpose       TEXT            NOT NULL,
  status        request_status  NOT NULL DEFAULT 'pending',
  admin_note    TEXT,
  processed_at  TIMESTAMPTZ,
  processed_by  UUID            REFERENCES public.profiles(id),
  created_at    TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE TRIGGER inventory_requests_updated_at
  BEFORE UPDATE ON public.inventory_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================================
-- 12. AUDIT LOGS
-- =============================================================

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id      UUID          NOT NULL REFERENCES public.profiles(id),
  action        TEXT          NOT NULL, -- e.g., 'UPDATE_ROLE', 'DELETE_PRODUCT'
  entity_type   TEXT          NOT NULL, -- e.g., 'profile', 'product'
  entity_id     UUID          NOT NULL,
  metadata      JSONB,        -- Store before/after state if needed
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- =============================================================
-- 13. ROW LEVEL SECURITY (RLS) POLICIES
-- =============================================================

-- ── inventory_requests ────────────────────────────────────────
ALTER TABLE public.inventory_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "requests_select_own"
  ON public.inventory_requests FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "requests_select_admin"
  ON public.inventory_requests FOR SELECT
  USING (public.is_admin());

CREATE POLICY "requests_insert_own"
  ON public.inventory_requests FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "requests_update_admin"
  ON public.inventory_requests FOR UPDATE
  USING (public.is_admin());

-- ── audit_logs ───────────────────────────────────────────────
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "audit_logs_select_admin"
  ON public.audit_logs FOR SELECT
  USING (public.is_admin());

-- (Insert policy for audit logs should be restricted to service role or special triggers)

-- Index for fast role lookups
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- =============================================================
-- 3. AUTO-CREATE PROFILE TRIGGER
-- Fires after a new user signs up via Supabase Auth.
-- Inserts a row into public.profiles with role = 'member'.
-- =============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    'member'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- =============================================================
-- 4. CATEGORIES
-- Simple product groupings. Admin manages these.
-- =============================================================

CREATE TABLE IF NOT EXISTS public.categories (
  id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT          NOT NULL UNIQUE,
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TRIGGER categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- =============================================================
-- 5. PRODUCTS
-- Core inventory items. Soft-deleted (is_deleted = true).
-- Quantity cannot go below 0 (enforced at application layer).
-- =============================================================

CREATE TABLE IF NOT EXISTS public.products (
  id             UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  name           TEXT          NOT NULL,
  sku            TEXT          NOT NULL UNIQUE,
  description    TEXT,
  quantity       INTEGER       NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  unit           TEXT          NOT NULL DEFAULT 'pcs',   -- pcs, kg, m, etc.
  min_threshold  INTEGER       NOT NULL DEFAULT 5 CHECK (min_threshold >= 0),
  max_threshold  INTEGER       NOT NULL DEFAULT 1000 CHECK (max_threshold > 0),
  is_deleted     BOOLEAN       NOT NULL DEFAULT FALSE,   -- soft delete
  category_id    UUID          NOT NULL REFERENCES public.categories(id),
  created_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

  CONSTRAINT max_gt_min CHECK (max_threshold > min_threshold)
);

-- Indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_products_category_id  ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_sku          ON public.products(sku);
CREATE INDEX IF NOT EXISTS idx_products_is_deleted   ON public.products(is_deleted);
-- GIN index for fast name/SKU text search
CREATE INDEX IF NOT EXISTS idx_products_name_trgm    ON public.products USING GIN (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_sku_trgm     ON public.products USING GIN (sku gin_trgm_ops);

CREATE TRIGGER products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- =============================================================
-- 6. TRANSACTIONS (Usage Log)
-- Immutable — never updated or deleted.
-- Records every stock movement: take, admin_add, admin_remove.
-- =============================================================

CREATE TABLE IF NOT EXISTS public.transactions (
  id           UUID              PRIMARY KEY DEFAULT gen_random_uuid(),
  quantity     INTEGER           NOT NULL CHECK (quantity > 0),
  purpose      TEXT              NOT NULL,              -- User-supplied reason (min 10 chars at app layer)
  note         TEXT,                                    -- Optional admin note for manual adjustments
  action_type  transaction_type  NOT NULL DEFAULT 'take',
  product_id   UUID              NOT NULL REFERENCES public.products(id),
  user_id      UUID              NOT NULL REFERENCES public.profiles(id),
  created_at   TIMESTAMPTZ       NOT NULL DEFAULT NOW()
  -- No updated_at — transactions are immutable
);

-- Indexes for log queries and filtering
CREATE INDEX IF NOT EXISTS idx_transactions_product_id  ON public.transactions(product_id);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id     ON public.transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at  ON public.transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_action_type ON public.transactions(action_type);


-- =============================================================
-- 7. STOCK ALERTS
-- One active alert per product (upserted via ON CONFLICT).
-- Deleted when stock returns to normal range.
-- =============================================================

CREATE TABLE IF NOT EXISTS public.stock_alerts (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_type  alert_type  NOT NULL,
  product_id  UUID        NOT NULL UNIQUE REFERENCES public.products(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER stock_alerts_updated_at
  BEFORE UPDATE ON public.stock_alerts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- =============================================================
-- 8. INVITE TOKENS
-- Admin invites new members via email.
-- Raw token is only in the email URL — DB stores SHA-256 hash.
-- =============================================================

CREATE TABLE IF NOT EXISTS public.invite_tokens (
  id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  email       TEXT          NOT NULL,
  token_hash  TEXT          NOT NULL UNIQUE,   -- SHA-256 hex digest of raw token
  expires_at  TIMESTAMPTZ   NOT NULL,          -- 72 hours from creation
  used_at     TIMESTAMPTZ,                     -- NULL = not yet used
  sent_by_id  UUID          NOT NULL REFERENCES public.profiles(id),
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- Indexes for token validation + admin lookup
CREATE INDEX IF NOT EXISTS idx_invite_tokens_token_hash ON public.invite_tokens(token_hash);
CREATE INDEX IF NOT EXISTS idx_invite_tokens_email      ON public.invite_tokens(email);


-- =============================================================
-- 9. HELPER FUNCTION — Is Current User Admin?
-- Used inside RLS policies.
-- =============================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;


-- =============================================================
-- 10. ROW LEVEL SECURITY (RLS) POLICIES
-- Enable RLS on all tables, then define per-table policies.
-- =============================================================

-- ── profiles ──────────────────────────────────────────────────
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Users can read their own profile
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

-- Admins can read all profiles
CREATE POLICY "profiles_select_admin"
  ON public.profiles FOR SELECT
  USING (public.is_admin());

-- Admins can update any profile (e.g., role changes)
CREATE POLICY "profiles_update_admin"
  ON public.profiles FOR UPDATE
  USING (public.is_admin());

-- Users can update their own name
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);


-- ── categories ────────────────────────────────────────────────
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- Any authenticated user can view categories
CREATE POLICY "categories_select_authed"
  ON public.categories FOR SELECT
  USING (auth.role() = 'authenticated');

-- Only admins can create/update/delete categories
CREATE POLICY "categories_insert_admin"
  ON public.categories FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "categories_update_admin"
  ON public.categories FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "categories_delete_admin"
  ON public.categories FOR DELETE
  USING (public.is_admin());


-- ── products ──────────────────────────────────────────────────
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- Any authenticated user can view non-deleted products
CREATE POLICY "products_select_authed"
  ON public.products FOR SELECT
  USING (auth.role() = 'authenticated' AND is_deleted = FALSE);

-- Admins can see soft-deleted products too
CREATE POLICY "products_select_admin_all"
  ON public.products FOR SELECT
  USING (public.is_admin());

-- Only admins can create/update/delete products
CREATE POLICY "products_insert_admin"
  ON public.products FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "products_update_admin"
  ON public.products FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "products_delete_admin"
  ON public.products FOR DELETE
  USING (public.is_admin());


-- ── transactions ──────────────────────────────────────────────
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- Members can only see their own transactions
CREATE POLICY "transactions_select_own"
  ON public.transactions FOR SELECT
  USING (auth.uid() = user_id);

-- Admins can see all transactions
CREATE POLICY "transactions_select_admin"
  ON public.transactions FOR SELECT
  USING (public.is_admin());

-- Any authenticated user can create a transaction (take item)
CREATE POLICY "transactions_insert_authed"
  ON public.transactions FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = user_id);

-- Transactions are immutable — no UPDATE or DELETE policies


-- ── stock_alerts ──────────────────────────────────────────────
ALTER TABLE public.stock_alerts ENABLE ROW LEVEL SECURITY;

-- Only admins can read/write stock alerts
CREATE POLICY "stock_alerts_admin_all"
  ON public.stock_alerts FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());


-- ── invite_tokens ─────────────────────────────────────────────
ALTER TABLE public.invite_tokens ENABLE ROW LEVEL SECURITY;

-- Admins can insert and view invite tokens
CREATE POLICY "invite_tokens_admin_select"
  ON public.invite_tokens FOR SELECT
  USING (public.is_admin());

CREATE POLICY "invite_tokens_admin_insert"
  ON public.invite_tokens FOR INSERT
  WITH CHECK (public.is_admin());

-- Public can validate a token by hash (used in invite flow, unauthenticated)
-- This is handled via a Supabase Edge Function or API Route with SERVICE_ROLE_KEY
-- to bypass RLS. Do NOT add a public SELECT policy here.

-- Allow admins to mark token as used (update used_at)
CREATE POLICY "invite_tokens_admin_update"
  ON public.invite_tokens FOR UPDATE
  USING (public.is_admin());


-- =============================================================
-- 11. SEED DATA
-- Run after schema is applied.
-- =============================================================

INSERT INTO public.categories (name) VALUES
  ('Resistors'),
  ('Capacitors'),
  ('Integrated Circuits'),
  ('Tools'),
  ('Cables & Connectors'),
  ('Microcontrollers'),
  ('Sensors'),
  ('Power Supplies')
ON CONFLICT (name) DO NOTHING;


-- =============================================================
-- 12. SAMPLE PRODUCTS (optional — for dev/testing)
-- Uses inline subqueries for category_id — no PL/pgSQL needed.
-- Requires seed categories to exist (section 11 above).
-- =============================================================

INSERT INTO public.products (name, sku, description, quantity, unit, min_threshold, max_threshold, category_id)
VALUES
  (
    '10kΩ Resistor 1/4W', 'RES-10K-0.25W',
    'Carbon film resistor, 10kΩ, ±5%, 250mW',
    500, 'pcs', 50, 5000,
    (SELECT id FROM public.categories WHERE name = 'Resistors')
  ),
  (
    '1kΩ Resistor 1/4W', 'RES-1K-0.25W',
    'Carbon film resistor, 1kΩ, ±5%, 250mW',
    300, 'pcs', 50, 5000,
    (SELECT id FROM public.categories WHERE name = 'Resistors')
  ),
  (
    'Digital Multimeter', 'TOOL-DMM-01',
    'Auto-ranging digital multimeter',
    3, 'pcs', 1, 10,
    (SELECT id FROM public.categories WHERE name = 'Tools')
  ),
  (
    'Soldering Iron 60W', 'TOOL-SI-60W',
    '60W adjustable temperature soldering iron',
    5, 'pcs', 2, 20,
    (SELECT id FROM public.categories WHERE name = 'Tools')
  ),
  (
    'ATmega328P DIP', 'IC-ATMEGA328-DIP',
    'Microcontroller IC, 28-pin DIP',
    80, 'pcs', 10, 500,
    (SELECT id FROM public.categories WHERE name = 'Integrated Circuits')
  )
ON CONFLICT (sku) DO NOTHING;


-- =============================================================
-- SCHEMA SUMMARY
-- =============================================================
-- Tables:       profiles, categories, products, transactions,
--               stock_alerts, invite_tokens
-- Enums:        user_role, transaction_type, alert_type
-- Functions:    update_updated_at_column(), handle_new_user(),
--               is_admin()
-- Triggers:     on_auth_user_created, *_updated_at (per table)
-- RLS:          Enabled on all 6 tables with granular policies
-- Extensions:   pgcrypto, pg_trgm
-- =============================================================
