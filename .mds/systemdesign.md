# System Design Document — Inventory Management System

## 1. System Overview

The Inventory Management System is a monolithic Next.js application backed by a PostgreSQL database and a separate Keycloak authentication server. It is designed for small-to-medium teams (up to ~200 users) managing physical inventory items.

---

## 2. Component Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                         BROWSER (Client)                          │
│                   Next.js App Router (React)                      │
│                   shadcn/ui + Tailwind CSS                        │
└──────────────────────────┬───────────────────────────────────────┘
                            │ HTTPS
              ┌─────────────▼─────────────┐
              │       Next.js Server       │
              │   App Router + API Routes  │
              │   Server Actions / Prisma  │
              └──────┬──────────┬──────────┘
                     │          │
          ┌──────────▼──┐  ┌────▼──────────────┐
          │  Keycloak    │  │   PostgreSQL        │
          │  Auth Server │  │   (Primary DB)      │
          │  (Port 8080) │  │   (Prisma ORM)      │
          └─────────────┘  └────────────────────┘
                                    │
                          ┌─────────▼──────────┐
                          │  Email Service      │
                          │  (Resend / SMTP)    │
                          └────────────────────┘
```

---

## 3. Authentication Flow

### Login Flow

```
User → /login → NextAuth signIn("keycloak")
     → Keycloak Login Page
     → User enters credentials
     → Keycloak returns auth code
     → NextAuth exchanges code for tokens
     → JWT stored in session (contains role claims)
     → Redirect to /dashboard
```

### Protected Route Flow

```
Request → middleware.ts
        → Check NextAuth session token
        → If no session → redirect /login
        → If session + correct role → allow
        → If session + wrong role → redirect /403
```

### Invite + Registration Flow

```
Admin fills invite form
  → POST /api/invite
  → Generate UUID token, hash it, store in DB (expires in 72h)
  → Send email: /invite/accept?token=<raw_uuid>

Invitee clicks link
  → GET /invite/accept?token=<raw_uuid>
  → Validate token (hash match, not expired, not used)
  → Redirect to Keycloak registration URL with email pre-filled
  → Invitee completes registration on Keycloak
  → Keycloak redirects to /invite/callback?token=<raw_uuid>
  → Mark token as used in DB
  → Assign `member` role via Keycloak Admin REST API
  → Redirect to /dashboard
```

---

## 4. API Design

All API routes are under `/api/` and enforce authentication + role checks.

### Products

| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | /api/products | Admin, Member | List all products (with filters) |
| POST | /api/products | Admin | Create a new product |
| GET | /api/products/:id | Admin, Member | Get product by ID |
| PATCH | /api/products/:id | Admin | Update product |
| DELETE | /api/products/:id | Admin | Soft-delete product |
| PATCH | /api/products/:id/quantity | Admin | Adjust quantity with note |

### Categories

| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | /api/categories | Admin, Member | List categories |
| POST | /api/categories | Admin | Create category |
| PATCH | /api/categories/:id | Admin | Update category |
| DELETE | /api/categories/:id | Admin | Delete category |

### Transactions (Take Item)

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | /api/transactions | Admin, Member | Take item (creates log entry + decrements stock) |
| GET | /api/transactions | Admin | Get all transactions |
| GET | /api/transactions/me | Member | Get own transactions |

### Invitations

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | /api/invite | Admin | Send invite email |
| GET | /api/invite/validate | Public | Validate invite token |
| POST | /api/invite/accept | Public | Consume token after registration |

### Users

| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | /api/users | Admin | List all users |
| PATCH | /api/users/:id/role | Admin | Change user role |
| DELETE | /api/users/:id | Admin | Deactivate user |

---

## 5. Data Flow: Take Item

```
User selects product → opens Take Item Dialog
  → Enters quantity + purpose
  → Client-side validation (quantity > 0, purpose.length >= 10)
  → POST /api/transactions { productId, quantity, purpose }

Server:
  → Verify session + role
  → Begin Prisma transaction:
      1. Fetch product, check stock >= requested quantity
      2. Decrement product.quantity
      3. Create Transaction log record
      4. Check if new quantity < minThreshold → create/update Alert record
  → Commit transaction
  → Return success response

Client:
  → Show Toast notification
  → Refresh product data
```

---

## 6. Stock Alert Logic

Stock alerts are evaluated synchronously after every stock change (take or admin adjustment).

```typescript
// After stock update:
if (product.quantity < product.minThreshold) {
  // Upsert LOW_STOCK alert
} else if (product.quantity > product.maxThreshold) {
  // Upsert OVERSTOCK alert
} else {
  // Delete any existing alert for this product
}
```

Alerts are stored in the `StockAlert` table and displayed in the dashboard and product list.

---

## 7. Security Design

| Concern | Solution |
|---|---|
| Authentication | Keycloak (OIDC). No passwords stored in app DB. |
| Authorization | Middleware checks JWT role claim on every request. |
| Invite tokens | Stored as SHA-256 hash. Raw token only in email link. |
| Input validation | Zod schemas on all API routes and Server Actions. |
| SQL injection | Prevented by Prisma ORM parameterized queries. |
| CSRF | Next.js Server Actions have built-in CSRF protection. |
| Session expiry | Keycloak token TTL enforced. Refresh tokens used. |

---

## 8. Deployment Architecture

### Docker Compose (Local / Self-hosted)

```yaml
services:
  app:
    build: .
    ports: ["3000:3000"]
    env_file: .env
    depends_on: [db, keycloak]

  db:
    image: postgres:16
    environment:
      POSTGRES_DB: inventory_db
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: secret
    volumes: [postgres_data:/var/lib/postgresql/data]

  keycloak:
    image: quay.io/keycloak/keycloak:24.0
    command: start-dev
    environment:
      KC_DB: postgres
      KC_DB_URL: jdbc:postgresql://db:5432/keycloak_db
      KEYCLOAK_ADMIN: admin
      KEYCLOAK_ADMIN_PASSWORD: admin
    ports: ["8080:8080"]
    depends_on: [db]

volumes:
  postgres_data:
```

---

## 9. Performance Considerations

- Prisma queries use `select` to fetch only required fields.
- Product list is paginated (default 20 items/page).
- Indexes on `Product.categoryId`, `Transaction.userId`, `Transaction.createdAt`.
- Server Components are used for read-heavy pages; Client Components only for interactive forms.
- Suspense + Skeleton loaders for async data fetching.
