# Architecture Document — IoT Inventory Management System

## Overview

This document describes the high-level architecture of the **IoT Inventory Management System** (IMS). Purpose-built for tracking high-value IoT components (sensors, microcontrollers, communication chips, modules, breakout boards, power units) in lab and makerspace environments, the system prioritizes **accountability** (who took what, when) and **traceability** (full historical timeline).

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14+ (App Router), shadcn/ui, Tailwind CSS |
| Backend | Next.js API Routes / Server Actions |
| Authentication | Keycloak (OpenID Connect / OAuth 2.0) |
| Database | Supabase (PostgreSQL) |
| File Storage | Supabase Storage (for mandatory item images) |
| Identity Provider | Keycloak |

---

## System Architecture

```mermaid
graph TB
    subgraph "Client Layer (Next.js - Browser)"
        UI["UI Layer (shadcn/ui)"]
        KC_P["KeycloakAuthProvider"]
        KC_H["useKeycloak Hook"]
        SA_C["Client Actions (Pickup/Drop)"]
    end

    subgraph "Logic & Protection Layer (Next.js - Server)"
        MW["Middleware (RBAC Guard)"]
        API_C["/api/auth/keycloak-check"]
        SA_S["Server Actions (Inventory Mutation)"]
        GS["getSession (Profile Sync)"]
    end

    subgraph "External Services"
        KC["Keycloak (OIDC Auth)"]
        S_DB[("Supabase DB (PostgreSQL)")]
        S_ST[("Supabase Storage (Images)")]
    end

    UI --> KC_P
    KC_P --> KC
    KC -.->|JWT Token| KC_P

    UI --> MW
    MW --> GS
    GS --> API_C
    API_C <--> S_DB

    SA_C --> SA_S
    SA_S --> S_DB
    SA_S --> S_ST

    UI --> KC_H
    KC_H --> UI
```

---

## Authentication & Onboarding Flow

```mermaid
sequenceDiagram
    participant User as User (Browser)
    participant KC as Keycloak
    participant App as Next.js App
    participant API as Auth API (keycloak-check)
    participant DB as Supabase DB

    User->>App: Visit /admin/users
    App->>App: Middleware checks kc_token
    App->>KC: Redirect to Login (if no token)
    KC->>User: Show Login Form
    User->>KC: Submit Credentials
    KC->>App: Redirect with Code/Token
    App->>API: POST /api/auth/keycloak-check (Verify Token)
    API->>DB: Lookup/Create Profile
    DB-->>API: Profile Data
    API-->>App: Session Details (Role/Admin)
    App->>User: Display Dashboard
```

---

## Role-Based Access Control Flowchart

```mermaid
flowchart TD
    Start([User Request]) --> Auth{Authenticated?}
    Auth -- No --> Login[Redirect to Keycloak Login]
    Login --> Auth
    Auth -- Yes --> Role{Check Role}

    Role -- Admin --> AdminHub[Admin Dashboard]
    Role -- User --> UserHub[User Dashboard]

    AdminHub --> A1[Catalog Control\nAdd / Update / Remove items]
    AdminHub --> A2[Taxonomy Management\nDefine Categories end-to-end]
    AdminHub --> A3[Oversight & Audit\nSystem-wide Monitoring]
    AdminHub --> A4[User & Invite Management\nToken-based Onboarding]
    AdminHub --> A5[Full Chain of Custody\nWho picked which item]
    AdminHub --> A6[Global Timeline\nFull historical audit trail]
    AdminHub --> A7[Stock Alert Config\nLow-stock notifications]

    UserHub --> U1[Item Operations\nAdd with mandatory image / Update / Remove]
    UserHub --> U2[Usage Lifecycle\nPickup with timestamp]
    UserHub --> U3[Drop / Return\nStock update + log entry]
    UserHub --> U4[Category-Constrained Edits\nAlteration per Admin-defined rules]
    UserHub --> U5[Personal Timeline\nOwn logs only]

    A1 & A2 & A3 & A4 & A5 & A6 & A7 --> DB[(Supabase DB)]
    U1 & U2 & U3 & U4 & U5 --> DB
```

---

## IoT Item Lifecycle Flowchart

```mermaid
flowchart LR
    Ingest([Item Ingestion]) --> Photo[Upload Mandatory Photo]
    Photo --> Stock[Set Initial Stock Count]
    Stock --> Tag[Assign Category Tag]
    Tag --> Catalog[(Catalog Entry Created)]

    Catalog --> Browse[User Browses Catalog]
    Browse --> Pickup[Pickup Action\nTimestamped checkout]
    Pickup --> Possession{Under Possession}
    Possession -- In Use --> Drop[Drop / Return Action\nStock quantity updated]
    Drop --> Log[Immutable Audit Entry\nwritten to logs table]
    Log --> Timeline[Event Timeline Updated]
    Timeline --> Browse

    Possession -- Lost / Missing --> Alert[Low-Stock Alert Triggered]
    Alert --> Admin[Admin Notified]
```

---

## Onboarding Flowchart

```mermaid
flowchart TD
    Admin([Admin]) --> GenToken[Generate Invite Token\nfor email address]
    GenToken --> SendEmail[Send Invite Email to User]
    SendEmail --> UserReg[User Registers on Keycloak]
    UserReg --> Redirect[First Login Redirect\nto Next.js App]
    Redirect --> API[POST /api/auth/keycloak-check]
    API --> Check{Email matches\ninvite token?}
    Check -- Yes --> CreateProfile[Create Supabase Profile\nwith assigned Role]
    Check -- No --> Reject[Access Denied]
    CreateProfile --> Dashboard[User Lands on Dashboard]
```

---

## Folder Structure

```
inventory-app/
├── app/
│   ├── (auth)/
│   │   └── login/                  # Auth entry point
│   ├── (dashboard)/
│   │   ├── layout.tsx              # Sidebar + Navbar layout
│   │   ├── dashboard/page.tsx      # Overview & Stats
│   │   ├── inventory/
│   │   │   ├── page.tsx            # Catalog View
│   │   │   └── [id]/page.tsx       # Detail + Timeline
│   │   ├── categories/page.tsx     # Admin-only taxonomy control
│   │   ├── members/page.tsx        # Role-wise audit (Chain of Custody)
│   │   ├── logs/page.tsx           # Global Event Timeline
│   │   └── admin/
│   │       ├── users/page.tsx      # User management + invites
│   │       └── alerts/page.tsx     # Stock alert config
│   ├── api/
│   │   ├── auth/keycloak-check/    # Session & Profile Sync
│   │   └── invite/                 # Token-based onboarding
│   └── layout.tsx
├── components/
│   ├── ui/                         # shadcn/ui components
│   ├── inventory/                  # Image-based entry forms
│   ├── dashboard/                  # Usage lifecycle tracking
│   └── shared/
├── lib/
│   ├── keycloak/                   # Client-side configuration
│   ├── auth/                       # JWT verification & session logic
│   └── supabase/                   # Database & Storage clients
├── middleware.ts                   # Role-based route protection
└── .env.local
```

---

## System Mind Maps

### 1. System Ecosystem & Modules

```mermaid
mindmap
  root((IoT IMS Hub))
    Identity
      Keycloak
      OIDC Flows
      Role Mapping
    Core Modules
      Inventory Catalog
      Category Taxonomy
      Pickup/Drop Engine
    Evidence & Audit
      Mandatory Imagery
      Event Timeline
      Chain of Custody
    Persistence
      Supabase PostgreSQL
      Supabase Storage
```

---

### 2. Role-Based Feature Matrix

```mermaid
mindmap
  root((Roles & Access))
    Admin
      Catalog Control
        Add Items
        Remove Items
        Update Items
      Taxonomy Ownership
        End-to-End Categories
      Oversight
        Chain of Custody
        Global Timeline
      User Management
        Invite Token Generation
        Role Assignment
      System Alerts
        Stock Low Notifications
    User
      Item Operations
        Add with Mandatory Image
        Update Item Details
        Remove Items
      Usage Lifecycle
        Pickup with Timestamp
        Drop with Stock Update
      Category-Bound Edits
        Alteration per Category Rules
      Personal Audit
        Own Event Timeline
```

---

### 3. IoT Item Lifecycle

```mermaid
mindmap
  root((Item Journey))
    Ingestion
      Mandatory Photo Upload
      Initial Stock Count
      Category Tagging
    Active Usage
      Catalog Browsing
      Pickup — Timestamped
      Under Possession
      Drop — Stock Update
    Historical Log
      Immutable Audit Entry
      Event Timeline Update
      Chain of Custody Record
```

---

### 4. Data & Persistence Layer

```mermaid
mindmap
  root((Persistence))
    Supabase PostgreSQL
      profiles table
        Keycloak UID mapping
        Role assignment
      inventory table
        Item records
        Stock quantity
      logs table
        Every mutation recorded
        Immutable entries
      categories table
        Admin-defined taxonomy
    Supabase Storage
      Mandatory item images
      High-resolution IoT part photos
    Row Level Security
      Users see own data
      Admin sees all
      Chain of Custody protected
```

---

## Core Features & Role-Based Access

### RBAC Matrix

| Action | Admin | User |
|---|---|---|
| **Catalog Control** (Add/Edit/Delete master entries) | ✅ | ✅ |
| **Taxonomy Ownership** (Manage Categories end-to-end) | ✅ | ❌ |
| **System Oversight** (View all users' activity) | ✅ | ❌ |
| **Chain of Custody** (Who picked which item) | ✅ | ❌ |
| **Timeline** (Full historical audit trail) | ✅ | ✅ (Own logs only) |
| **Usage Tracking** (Pickup/Drop with timestamps) | ✅ | ✅ |
| **Image Evidence** (Mandatory on item add) | ✅ | ✅ |
| **Alteration by Category** | ✅ | ✅ (Rules-bound) |
| **User & Invite Management** | ✅ | ❌ |
| **Stock Alert Configuration** | ✅ | ❌ |

---

## Authentication & Onboarding

### Keycloak Integration
- **Identity Provider**: Keycloak manages the master user database and OpenID Connect flows.
- **Session Sync**: `/api/auth/keycloak-check` maps Keycloak tokens to Supabase `profiles` on first login.
- **Roles**: `admin` and `user` roles are managed in Keycloak and enforced via middleware.

### Onboarding Flow
1. **Invite**: Admin generates a token for an email address.
2. **Keycloak Registration**: Invitee signs up on Keycloak using the invite link.
3. **Profile Provisioning**: On first redirect, the system cross-references the email/token and creates the Supabase profile with the assigned role.

---

## Key Design Decisions

- **Traceability First**: Every mutation (Add, Update, Remove, Pickup, Drop) is recorded in a `logs` table to build a "Timeline" view — no operation goes unlogged.
- **Image-Centric Catalog**: Mandatory image upload via Supabase Storage ensures visual identification of all IoT components.
- **Hybrid Auth**: Keycloak handles identity; the local `profiles` table handles system-specific permissions and chain-of-custody metadata.
- **Atomic Operations**: All pickup/drop events use DB transactions to ensure `quantity` and `logs` remain perfectly synced.
- **Category-Bound Edits**: Users can only alter item fields within constraints defined by Admin-owned categories, preventing taxonomy drift.

---

## Technical Specifications

- **Database RLS**: Row Level Security ensures users can only see relevant data; sensitive admin views (Chain of Custody) are protected at the DB layer.
- **Mobile Friendly**: UI assumes users may be on-the-spot in a lab, with responsive camera-input support for capturing item images.
- **Stock Guard**: Low-stock alerts are triggered on catalog updates or pickup actions to prevent silent stockouts.
- **Immutable Audit Log**: The `logs` table is append-only — no updates or deletes — ensuring a tamper-proof chain of custody.
