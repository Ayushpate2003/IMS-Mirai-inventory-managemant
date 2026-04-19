# Product Requirements Document (PRD) — Inventory Management System

## Product Overview

The Inventory Management System is an internal web application designed for organizations (labs, workshops, offices) to track electronic components, tools, and consumables. It provides real-time stock visibility, role-based access, usage accountability, and audit trails.

---

## Users & Roles

### Admin
- Full control over inventory, users, and system configuration.
- Can invite new members via email.
- Reviews usage logs and approves/monitors activity.

### Member
- Can browse inventory and take/request items.
- Must provide a reason/purpose before taking any item.
- Can view only their own usage history.

---

## Functional Requirements

### FR-1: Authentication

| ID | Requirement |
|---|---|
| FR-1.1 | Users must log in using Keycloak (OIDC). Direct username/password login is not supported. |
| FR-1.2 | Session tokens must carry role claims (`admin` or `member`). |
| FR-1.3 | Unauthenticated users are redirected to the Keycloak login page. |
| FR-1.4 | Users can log out, which invalidates the session. |

### FR-2: Admin Invite System

| ID | Requirement |
|---|---|
| FR-2.1 | Admin can enter an email address and send an invite. |
| FR-2.2 | The system generates a unique, single-use invite token with a 72-hour expiry. |
| FR-2.3 | An email is sent to the invitee with a registration link containing the token. |
| FR-2.4 | On following the link, the invitee is directed to complete Keycloak registration. |
| FR-2.5 | On successful registration, the token is consumed and the user is assigned the `member` role. |
| FR-2.6 | Expired or already-used tokens show an error page. |

### FR-3: Product Management

| ID | Requirement |
|---|---|
| FR-3.1 | Admin can add a product with: name, SKU, description, category, unit, quantity, minimum threshold, maximum threshold. |
| FR-3.2 | Admin can edit any product field at any time. |
| FR-3.3 | Admin can soft-delete a product (hidden from users, preserved in logs). |
| FR-3.4 | Products are listed in a searchable, filterable table. |
| FR-3.5 | Each product has a detail page showing current stock, history, and metadata. |

### FR-4: Category Management

| ID | Requirement |
|---|---|
| FR-4.1 | Admin can create, rename, and delete categories (e.g., Resistors, ICs, Tools, Cables). |
| FR-4.2 | Products must belong to exactly one category. |
| FR-4.3 | Category list is shown as a filter sidebar on the inventory page. |

### FR-5: Stock & Quantity Management

| ID | Requirement |
|---|---|
| FR-5.1 | Admin can manually increase or decrease a product's quantity with an optional note. |
| FR-5.2 | Quantity cannot go below 0. |
| FR-5.3 | System triggers a low-stock alert when quantity falls below the minimum threshold. |
| FR-5.4 | System triggers an overstock alert when quantity exceeds the maximum threshold. |
| FR-5.5 | Alerts are shown as badges in the dashboard and product list. |

### FR-6: Item Request / Take Flow

| ID | Requirement |
|---|---|
| FR-6.1 | Any authenticated user can browse the inventory and initiate a "Take Item" action. |
| FR-6.2 | User must enter quantity and a mandatory purpose/reason (minimum 10 characters). |
| FR-6.3 | System validates that requested quantity does not exceed available stock. |
| FR-6.4 | On confirmation, stock is decremented and a usage log entry is created. |
| FR-6.5 | User receives a success notification with a summary. |

### FR-7: Usage Logs

| ID | Requirement |
|---|---|
| FR-7.1 | Every stock transaction is logged with: product name, quantity, user name, purpose, timestamp, action type (take / admin adjustment). |
| FR-7.2 | Members can view their own usage log. |
| FR-7.3 | Admins can view the complete log across all users. |
| FR-7.4 | Logs are filterable by: date range, user, product, category. |
| FR-7.5 | Logs are read-only and cannot be deleted. |

### FR-8: Dashboard

| ID | Requirement |
|---|---|
| FR-8.1 | Dashboard shows total products, total categories, active alerts, and recent transactions. |
| FR-8.2 | Low-stock and overstock alerts are highlighted. |
| FR-8.3 | Quick-action buttons for "Add Product" and "Take Item" are visible. |

### FR-9: Search & Filters

| ID | Requirement |
|---|---|
| FR-9.1 | Global search by product name or SKU. |
| FR-9.2 | Filter inventory by category, stock status (normal / low / overstock). |
| FR-9.3 | Sort inventory by name, quantity, or date added. |

---

## Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-1 | Page load time under 2 seconds on standard broadband. |
| NFR-2 | All forms must validate inputs client-side and server-side. |
| NFR-3 | All API routes must verify authentication and role before processing. |
| NFR-4 | Invite tokens must be hashed in the database (not stored in plain text). |
| NFR-5 | Application must be responsive and usable on tablet screen sizes (768px+). |
| NFR-6 | All database writes that affect both stock and logs must use atomic transactions. |

---

## UI Component Plan (shadcn/ui)

| Screen | shadcn Components |
|---|---|
| Login | Card, Button |
| Dashboard | Card, Badge, Alert, Skeleton |
| Inventory List | Table, Input, Select, Badge, DropdownMenu |
| Product Form | Form, Input, Textarea, Select, Button, Dialog |
| Take Item Dialog | Dialog, Form, Input, Textarea, Button |
| Usage Logs | Table, DatePicker, Select, Badge |
| Invite Member | Dialog, Form, Input, Button |
| User Management | Table, Badge, DropdownMenu |
| Alerts | Alert, Badge |

---

## Assumptions

- The system is used internally; no public registration is allowed.
- All users must be invited by an Admin.
- Keycloak is pre-configured with the `inventory` realm before deployment.
- Email sending is available via SMTP credentials.
