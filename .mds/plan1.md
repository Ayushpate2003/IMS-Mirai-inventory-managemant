# IM (IoT Inventory Management) - Execution Plan v1

## 1) Goal

Build a production-ready inventory SaaS in two phases with an MVP in <= 30 days.

- Main project: IM (IoT Inventory Management)
- Team size: 2-4 developers
- Stack: Next.js, Node runtime, PostgreSQL (Supabase), Keycloak, object storage (S3/R2)

---

## 2) Delivery Phases

### Phase 1 (Weeks 1-4): Core Operations (MVP)

Modules:
- Item Operations (CRUD)
- Usage Tracking

Primary outcomes:
- Item CRUD with image upload
- Stock movement operations (take, return, admin add/remove, replace)
- Transaction logs and timeline
- Low-stock alert baseline
- Authentication and access control via Keycloak invite flow

### Phase 2 (Weeks 5-8): Governance

Modules:
- Catalog Control
- Oversight & Audit

Primary outcomes:
- Category governance controls
- Monitoring and accountability reporting
- Full audit and timeline explorer
- IoT event ingestion hardening

---

## 3) Authentication and Access Model (Keycloak + Admin Invite)

## Required flow

1. Admin user logs in through Keycloak.
2. Admin sends invite from app (`/admin/invites`).
3. Invite creates one-time token with expiration in DB.
4. Invited user opens invite link and completes acceptance.
5. User then authenticates via Keycloak (Google IdP).
6. Backend maps authenticated email to invite/profile.
7. Access granted only if:
   - invite was valid, and
   - user is active, and
   - role is assigned.

## Role policy

- Admin:
  - Can invite users.
  - Can manage categories, governance, and adjustments.
  - Can access all admin routes.
- User:
  - Can perform operations (take/return/update based on policy).
  - Cannot access admin-only routes.

## Auth implementation notes

- Keep role checks server-side (`requireAdmin`, session checks).
- Use Keycloak token verification with JWKS.
- Persist secure session/cookie for server rendering.
- Reject unauthorized emails before route access.
- Enforce invite token consumption before user activation.

---

## 4) System Blueprint (Phase -> Module -> Feature -> Tasks -> Tech)

## Phase 1

### Module: Item Operations (CRUD)

Feature: Item add with image
- Backend tasks:
  - `POST /api/items`
  - upload endpoint with signed URL
  - validate SKU uniqueness
- Frontend tasks:
  - create item page/form
  - image upload UI
  - category selection
- Tech:
  - Next.js App Router, Zod, Supabase Postgres, object storage

Feature: Add/Update/Remove item
- Backend tasks:
  - `PATCH /api/items/:id`
  - soft delete action
  - stock adjustment transaction wrapper
- Frontend tasks:
  - edit modal/page
  - delete confirmation
  - product action dialog
- Tech:
  - Server Actions/API handlers, transaction-safe SQL

### Module: Usage Tracking

Feature: Pickup and drop (return) timeline
- Backend tasks:
  - `POST /api/transactions`
  - `GET /api/transactions`
  - item history endpoint
- Frontend tasks:
  - take/return action forms
  - transaction table with filters
  - timeline view
- Tech:
  - Postgres indexed queries, date filtering

Feature: Alteration by category
- Backend tasks:
  - aggregate category usage query
- Frontend tasks:
  - category usage summary card/chart
- Tech:
  - SQL group-by, dashboard widgets

## Phase 2

### Module: Catalog Control

Feature: Catalog governance (add/remove/update/category policy)
- Backend tasks:
  - category CRUD APIs
  - policy validation hooks
- Frontend tasks:
  - category management screen
  - policy warnings in forms
- Tech:
  - Next.js, Supabase, validation guards

### Module: Oversight & Audit

Feature: Monitoring, who-picked-what, timeline history
- Backend tasks:
  - audit event table and write hooks
  - admin reporting APIs
- Frontend tasks:
  - audit explorer
  - admin analytics dashboard
- Tech:
  - immutable audit logs, role-gated endpoints

---

## 5) Week-by-Week Plan (8 Weeks)

### Week 1
- Finalize schema v1: users, profiles, items, categories, transactions, invite_tokens.
- Setup Keycloak realm/client + Google IdP.
- Implement login callback/session verification.
- Implement admin invite API and invite acceptance UI.

### Week 2
- Build item CRUD endpoints and UI.
- Build image upload flow.
- Add role-based route guards (admin/user).

### Week 3
- Build stock transaction engine (take/return/add/remove/replace).
- Build transaction list page and filters.
- Add low-stock alert create/remove logic.

### Week 4 (MVP Release)
- QA pass, fix auth edge cases, rate-limit key endpoints.
- Deploy MVP with monitoring and backup policy.
- UAT + launch.

### Week 5
- Category governance controls and admin category page.
- Catalog quality checks (missing category, duplicate SKU handling).

### Week 6
- Build oversight dashboard (who picked what).
- Add audit timeline explorer.

### Week 7
- IoT ingestion endpoint (`/api/iot/events`) with signature validation.
- Map device events to stock transactions.

### Week 8
- Performance tuning (indexes, query optimization).
- Security hardening and compliance cleanup.
- Reporting polish and handover documentation.

---

## 6) MVP Scope (Must Have in <= 30 Days)

- Keycloak login + secure session
- Admin invite user flow (token + consume + activate)
- Item CRUD + image
- Stock adjustments and transaction logging
- Usage log page
- Low-stock baseline alerts
- Admin-only protection for governance actions

## Skip initially (post-MVP)

- Advanced anomaly detection
- Complex workflow approvals
- Deep IoT command/control orchestration
- Multi-region infrastructure

---

## 7) Risks and Mitigations

### Technical
- Stock race conditions:
  - Mitigation: DB transactions and row-level consistency checks.
- Auth complexity (Keycloak + app session):
  - Mitigation: one clear source of truth for role checks server-side.

### Scalability
- Growing transaction history query cost:
  - Mitigation: indexes on `created_at`, `item_id`, `user_id`, `action_type`.

### Security
- Unauthorized admin access:
  - Mitigation: enforce server-side guards on every admin route/API.
- Invite abuse/replay:
  - Mitigation: single-use hashed tokens with strict expiry and audit trail.

---

## 8) Definition of Done (MVP)

- Admin can invite a user, user can accept invite, and sign in through Keycloak.
- User can perform permitted operations without admin privileges.
- Admin can perform protected governance actions.
- Every stock change is traceable in transactions.
- Core pages are stable in production with logging and error handling.

