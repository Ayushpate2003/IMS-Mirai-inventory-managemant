# MVP Document — Inventory Management System

## Goal

Deliver a working, deployable inventory management system that covers the core loop: **Admin sets up inventory → Members take items → System logs usage → Admin reviews**.

The MVP excludes advanced analytics, bulk imports, and integrations. It focuses on reliability and correctness of the core flow.

---

## MVP Scope

### Phase 1 — Foundation (Week 1–2)

**Authentication & User Setup**
- Keycloak integration via NextAuth.js
- Login / Logout flow
- Role-based middleware (Admin / Member)
- Admin invite flow via email link
- Invite token storage and validation

**Database Setup**
- PostgreSQL + Prisma schema
- Seed data for categories and sample products

---

### Phase 2 — Inventory Core (Week 2–3)

**Product Management (Admin only)**
- Add new product (name, SKU, category, quantity, unit, min/max threshold, description)
- Edit product details
- Delete product (soft delete)
- View product list with search and category filter

**Category Management (Admin only)**
- Create / Edit / Delete categories
- Assign categories to products

**Stock Alerts**
- Automatically flag products below minimum threshold
- Display alert badges in dashboard and product list

---

### Phase 3 — User Actions (Week 3–4)

**Item Request / Take Flow (Admin + Member)**
- Browse available inventory
- Select product and enter quantity to take
- Mandatory purpose/reason field before confirming
- System records: item, quantity, user, purpose, timestamp

**Usage Log**
- Members see their own transaction history
- Admins see all transactions with filters (date, user, product, category)

---

### Phase 4 — Dashboard & Polish (Week 4–5)

**Dashboard**
- Total products count
- Low stock alert count
- Recent transactions feed
- Quick-action buttons (Add Product, Take Item)

**Search & Filters**
- Search by product name or SKU
- Filter by category, stock status

**UI Polish**
- shadcn/ui components throughout (Table, Dialog, Form, Badge, Alert, Card)
- Responsive layout (mobile-friendly sidebar)
- Toast notifications for all actions

---

## Out of Scope for MVP

- Bulk CSV import/export
- Barcode / QR scanning
- Email notifications for low stock
- Product image uploads
- Advanced analytics / charts
- Multi-warehouse / location tracking
- External integrations (ERP, procurement)
- Two-factor authentication (handled by Keycloak optionally)

---

## Success Criteria

- Admin can log in and add products with categories
- Admin can invite a member via email; member receives link, registers, and gets access
- Member can take an item, enter a purpose, and the transaction is logged
- Admin can view the full usage log filtered by user, date, or product
- Low-stock alerts appear correctly on the dashboard
- All routes are protected by role-based middleware

---

## MVP Deliverables

- Deployed Next.js application (local Docker or Vercel)
- Running Keycloak instance with `inventory` realm configured
- PostgreSQL database with Prisma migrations applied
- README with setup instructions
