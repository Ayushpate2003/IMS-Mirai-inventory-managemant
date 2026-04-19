# Database Document — Inventory Management System

## Overview

The application uses **PostgreSQL 16** as the primary database, managed via **Prisma ORM**. The schema covers users, products, categories, transactions (usage logs), stock alerts, and invite tokens.

---

## Connection Configuration

### Environment Variable

```env
DATABASE_URL="postgresql://postgres:secret@localhost:5432/inventory_db?schema=public"
```

### Prisma Setup

```bash
# Install Prisma
npm install prisma @prisma/client

# Initialize
npx prisma init

# After editing schema.prisma, run migrations
npx prisma migrate dev --name init

# Generate Prisma client
npx prisma generate

# Seed database
npx prisma db seed
```

---

## Prisma Schema

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ─────────────────────────────────────────
// USER
// Synced from Keycloak after first login.
// Keycloak is the source of truth for auth.
// ─────────────────────────────────────────
model User {
  id           String        @id @default(cuid())
  keycloakId   String        @unique   // Keycloak sub claim
  email        String        @unique
  name         String
  role         Role          @default(MEMBER)
  isActive     Boolean       @default(true)
  createdAt    DateTime      @default(now())
  updatedAt    DateTime      @updatedAt

  transactions Transaction[]
  invitesSent  InviteToken[] @relation("SentBy")

  @@index([email])
  @@index([keycloakId])
}

enum Role {
  ADMIN
  MEMBER
}

// ─────────────────────────────────────────
// CATEGORY
// ─────────────────────────────────────────
model Category {
  id        String    @id @default(cuid())
  name      String    @unique
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt

  products  Product[]
}

// ─────────────────────────────────────────
// PRODUCT
// ─────────────────────────────────────────
model Product {
  id           String        @id @default(cuid())
  name         String
  sku          String        @unique
  description  String?
  quantity     Int           @default(0)
  unit         String        @default("pcs")   // pcs, meters, kg, etc.
  minThreshold Int           @default(5)
  maxThreshold Int           @default(1000)
  isDeleted    Boolean       @default(false)   // soft delete
  createdAt    DateTime      @default(now())
  updatedAt    DateTime      @updatedAt

  categoryId   String
  category     Category      @relation(fields: [categoryId], references: [id])

  transactions Transaction[]
  alert        StockAlert?

  @@index([categoryId])
  @@index([sku])
  @@index([isDeleted])
}

// ─────────────────────────────────────────
// TRANSACTION (Usage Log)
// Immutable once created.
// ─────────────────────────────────────────
model Transaction {
  id          String          @id @default(cuid())
  quantity    Int
  purpose     String
  actionType  TransactionType @default(TAKE)
  note        String?         // Optional admin note for manual adjustments
  createdAt   DateTime        @default(now())

  productId   String
  product     Product         @relation(fields: [productId], references: [id])

  userId      String
  user        User            @relation(fields: [userId], references: [id])

  @@index([productId])
  @@index([userId])
  @@index([createdAt])
}

enum TransactionType {
  TAKE            // Member/Admin takes item from stock
  ADMIN_ADD       // Admin manually adds stock
  ADMIN_REMOVE    // Admin manually removes stock
}

// ─────────────────────────────────────────
// STOCK ALERT
// One active alert per product (upserted).
// ─────────────────────────────────────────
model StockAlert {
  id          String      @id @default(cuid())
  alertType   AlertType
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt

  productId   String      @unique
  product     Product     @relation(fields: [productId], references: [id])
}

enum AlertType {
  LOW_STOCK
  OVERSTOCK
}

// ─────────────────────────────────────────
// INVITE TOKEN
// Admin invites a new member via email.
// ─────────────────────────────────────────
model InviteToken {
  id          String    @id @default(cuid())
  email       String
  tokenHash   String    @unique   // SHA-256 hash of the raw token
  expiresAt   DateTime
  usedAt      DateTime?
  createdAt   DateTime  @default(now())

  sentById    String
  sentBy      User      @relation("SentBy", fields: [sentById], references: [id])

  @@index([tokenHash])
  @@index([email])
}
```

---

## Entity Relationship Diagram

```
User ──────────────── Transaction ──────────── Product
  │  (1 : many)             │      (many : 1)     │
  │                          │                      │
  │                   TransactionType           Category
  │                                            (many : 1)
  │
InviteToken (sent by User)
                                            Product ── StockAlert
                                                       (1 : 0..1)
```

---

## Table Descriptions

### `User`
Stores app-level user records synced from Keycloak. The `keycloakId` field maps to Keycloak's `sub` claim. Roles are mirrored here for fast query access (source of truth remains Keycloak).

### `Category`
Simple grouping for products. Examples: Resistors, Capacitors, ICs, Tools, Cables, Consumables.

### `Product`
Core inventory item. Soft-deleted products (`isDeleted: true`) are hidden from users but preserved for log integrity. Quantity cannot be negative (enforced at application layer).

### `Transaction`
Immutable log of every stock movement. Never deleted. Covers member take actions and admin manual adjustments. Stores a copy of the purpose/note at time of transaction.

### `StockAlert`
One record per product when the product breaches a stock threshold. Upserted on every stock change; deleted when stock returns to normal range.

### `InviteToken`
Stores hashed invite tokens sent by admins. Raw token is only sent via email and never stored. Token is single-use and expires in 72 hours.

---

## Seed Data

```typescript
// prisma/seed.ts
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Categories
  const categories = await prisma.category.createMany({
    data: [
      { name: "Resistors" },
      { name: "Capacitors" },
      { name: "Integrated Circuits" },
      { name: "Tools" },
      { name: "Cables & Connectors" },
      { name: "Microcontrollers" },
    ],
    skipDuplicates: true,
  });

  console.log("Seeded categories:", categories.count);

  // Sample admin user (created after first Keycloak login)
  // This is just a placeholder — real users sync from Keycloak
  console.log("Seed complete.");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
```

---

## Migration Commands

```bash
# Create and apply a new migration
npx prisma migrate dev --name <migration_name>

# Apply migrations in production
npx prisma migrate deploy

# View database in Prisma Studio
npx prisma studio

# Reset database (development only)
npx prisma migrate reset
```

---

## Indexes Summary

| Table | Index Columns | Purpose |
|---|---|---|
| User | email, keycloakId | Fast lookup on login sync |
| Product | categoryId, sku, isDeleted | Filter by category / search |
| Transaction | productId, userId, createdAt | Log queries and filtering |
| InviteToken | tokenHash, email | Token validation + email lookup |

---

## Database Notes

- **Soft deletes on Product**: Use `where: { isDeleted: false }` in all product queries.
- **Atomic transactions**: All `Transaction` inserts and `Product.quantity` updates must use `prisma.$transaction([...])`.
- **No cascade deletes**: Transactions and alerts reference products by ID. Products are soft-deleted to preserve referential integrity.
- **Role sync**: After changing a user's role in Keycloak, update the `User.role` field in PostgreSQL to keep them in sync (handled in the `/api/users/:id/role` endpoint).
