# Architecture Document — Inventory Management System

## Overview

This document describes the high-level architecture of the Inventory Management System — a web application built with Next.js, shadcn/ui, Keycloak authentication, and PostgreSQL. It is designed to manage electronic components and tools, support role-based access (Admin / Member), and provide full audit trails of inventory usage.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14+ (App Router), shadcn/ui, Tailwind CSS |
| Backend | Next.js API Routes / Server Actions |
| Authentication | Keycloak (OpenID Connect / OAuth 2.0) |
| Database | PostgreSQL |
| ORM | Prisma |
| Email (Invites) | Nodemailer / Resend |
| Deployment | Docker / Vercel + Keycloak on VPS |

---

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT BROWSER                        │
│              Next.js App (shadcn/ui + Tailwind)              │
└─────────────────────┬───────────────────────────────────────┘
                       │  HTTPS
          ┌────────────▼────────────┐
          │    Next.js Server        │
          │  (API Routes / Actions)  │
          └────┬──────────┬─────────┘
               │          │
    ┌──────────▼──┐   ┌───▼──────────────┐
    │  Keycloak    │   │   PostgreSQL DB   │
    │  Auth Server │   │   (via Prisma)    │
    └─────────────┘   └──────────────────┘
```

---

## Folder Structure

```
inventory-app/
├── app/
│   ├── (auth)/
│   │   └── login/                  # Keycloak redirect page
│   ├── (dashboard)/
│   │   ├── layout.tsx              # Sidebar + Navbar layout
│   │   ├── dashboard/page.tsx      # Overview & stats
│   │   ├── inventory/
│   │   │   ├── page.tsx            # Product list
│   │   │   └── [id]/page.tsx       # Product detail
│   │   ├── categories/page.tsx     # Category management
│   │   ├── requests/page.tsx       # Item request/take flow
│   │   ├── logs/page.tsx           # Usage logs
│   │   └── admin/
│   │       ├── users/page.tsx      # User management + invites
│   │       └── alerts/page.tsx     # Stock alert config
│   ├── api/
│   │   ├── auth/[...nextauth]/     # NextAuth + Keycloak adapter
│   │   ├── products/               # CRUD endpoints
│   │   ├── categories/
│   │   ├── requests/
│   │   ├── logs/
│   │   └── invite/                 # Admin invite endpoint
│   └── layout.tsx
├── components/
│   ├── ui/                         # shadcn/ui components
│   ├── inventory/                  # Domain-specific components
│   ├── dashboard/
│   └── shared/
├── lib/
│   ├── prisma.ts                   # Prisma client singleton
│   ├── auth.ts                     # Auth helpers
│   └── mailer.ts                   # Email utility
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── middleware.ts                   # Route protection
└── .env
```

---

## Authentication Architecture

### Keycloak Integration

- Keycloak runs as a standalone service (Docker container or hosted instance).
- Next.js uses **NextAuth.js** with the Keycloak provider (OpenID Connect).
- On login, user is redirected to Keycloak → authenticates → returns JWT to Next.js.
- Session is stored via NextAuth session strategy (JWT or database).
- Roles (`admin`, `member`) are managed inside Keycloak realm roles and mapped to the JWT token.

### Invite Flow

1. Admin enters an email address in the "Invite Member" form.
2. System generates a unique invite token (UUID), stores it in DB with expiry.
3. An email is sent to the invitee with a signup link: `/invite/accept?token=<uuid>`.
4. Invitee clicks the link → redirected to Keycloak registration with pre-filled email.
5. After successful Keycloak registration, invite token is consumed and user is assigned the `member` role.

---

## Role-Based Access Control (RBAC)

| Action | Admin | Member |
|---|---|---|
| View inventory | ✅ | ✅ |
| Add / Edit / Delete products | ✅ | ❌ |
| Manage categories | ✅ | ❌ |
| Take / Request items | ✅ | ✅ |
| View own usage logs | ✅ | ✅ |
| View all usage logs | ✅ | ❌ |
| Set stock alerts | ✅ | ❌ |
| Invite members | ✅ | ❌ |
| Manage users | ✅ | ❌ |

Middleware (`middleware.ts`) enforces role checks on every protected route using the NextAuth session token.

---

## Key Design Decisions

- **shadcn/ui** is used for all UI components — installed via `npx shadcn@latest init -t next`.
- **Server Actions** are preferred over API routes for form mutations (add product, take item, etc.).
- **Prisma** handles all DB queries with type safety.
- **Audit logs** are written atomically with every inventory transaction using Prisma transactions.
- **Stock alerts** are evaluated on every inventory update (server-side check post-mutation).

---

## Environment Configuration

```env
# App
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_secret

# Keycloak
KEYCLOAK_CLIENT_ID=inventory-app
KEYCLOAK_CLIENT_SECRET=your_keycloak_secret
KEYCLOAK_ISSUER=http://localhost:8080/realms/inventory

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/inventory_db

# Email
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=no-reply@example.com
SMTP_PASS=your_smtp_password
```
