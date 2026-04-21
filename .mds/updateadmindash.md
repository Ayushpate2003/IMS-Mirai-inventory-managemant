# Admin Dashboard Update Plan — IMS MIRAI

## Current State (from screenshot)

The current dashboard has:
- 3 stat cards: Total Products (5), Low Stock (0), Total Transactions (0)
- Recent Transactions table (empty state)
- System Status card with "All Good" alert
- Minimal left sidebar with only "Dashboard" link

The dashboard is functional but minimal. This document defines all the upgrades needed to make it production-ready and useful for a real admin.

---

## Goals

- Give admin a true **command center** — see everything at a glance
- Surface **actionable data** (not just counts)
- Add **navigation** for all system modules
- Add **quick actions** to speed up common tasks
- Make the **Recent Transactions** table actually useful with filters
- Show **stock health visually** (charts, progress bars)

---

## 1. Sidebar Navigation Updates

### Current
Only "Dashboard" is in the sidebar.

### Updated Sidebar Links

```
IMS MIRAI (logo + name)
─────────────────────────
📊  Dashboard              ← current
📦  Inventory              ← ADD
🏷️  Categories             ← ADD
🔁  Transactions / Logs    ← ADD
👥  Users                  ← ADD (Admin only)
✉️  Invitations            ← ADD (Admin only)
⚙️  Settings               ← ADD
─────────────────────────
[User avatar + name]
[Logout button]
```

### shadcn Components
- `SidebarProvider`, `Sidebar`, `SidebarMenu`, `SidebarMenuItem`, `SidebarMenuButton` from shadcn/ui sidebar
- Use `Separator` between sections
- Show active route with highlighted state

---

## 2. Stat Cards — Expand & Improve

### Current Cards
| Card | Value |
|---|---|
| Total Products | 5 |
| Low Stock | 0 |
| Total Transactions | 0 |

### Updated Cards (6 total, in 3+3 grid)

#### Row 1 — Inventory Health
| Card | Data | Icon | Color Accent |
|---|---|---|---|
| Total Products | Count of active products | Package | Blue |
| Low Stock Alerts | Products below minThreshold | AlertTriangle | Amber/Orange |
| Out of Stock | Products at quantity = 0 | XCircle | Red |

#### Row 2 — Activity
| Card | Data | Icon | Color Accent |
|---|---|---|---|
| Total Transactions | All-time log count | ArrowLeftRight | Green |
| Transactions Today | Logs created today | Clock | Purple |
| Active Members | Users with MEMBER role | Users | Indigo |

### Card Enhancements
Each card should include:
- **Trend indicator**: ↑ or ↓ with percentage change vs. last 7 days (small text below value)
- **Clickable**: clicking Low Stock card navigates to `/inventory?filter=low_stock`
- **Skeleton loader** while data fetches

```tsx
// Example card structure
<Card className="cursor-pointer hover:shadow-md transition-shadow">
  <CardHeader className="flex flex-row items-center justify-between pb-2">
    <CardTitle className="text-sm font-medium text-muted-foreground">
      Low Stock Alerts
    </CardTitle>
    <AlertTriangle className="h-4 w-4 text-amber-500" />
  </CardHeader>
  <CardContent>
    <div className="text-2xl font-bold">3</div>
    <p className="text-xs text-muted-foreground mt-1">
      Items below threshold
    </p>
    <p className="text-xs text-amber-600 mt-1">↑ 2 since yesterday</p>
  </CardContent>
</Card>
```

---

## 3. Recent Transactions Table — Upgrade

### Current
- Shows Product, User, Quantity, Time columns
- Empty state: "No recent transactions found."
- No filters, no pagination, no actions

### Updated Table

#### New Columns
| Column | Description |
|---|---|
| Product | Name + category badge |
| User | Name + avatar initials |
| Quantity | With unit (e.g., "5 pcs") |
| Purpose | Truncated with tooltip on hover |
| Type | Badge: TAKE / ADMIN_ADD / ADMIN_REMOVE |
| Time | Relative time ("2 minutes ago") with full datetime on hover |

#### New Controls Above Table
```
[Search by product or user...]   [Category ▼]   [Type ▼]   [Date Range ▼]
                                                          Showing last 10 | View All →
```

#### Empty State Improvement
```tsx
<div className="flex flex-col items-center py-12 text-muted-foreground">
  <ArrowLeftRight className="h-10 w-10 mb-3 opacity-30" />
  <p className="font-medium">No transactions yet</p>
  <p className="text-sm">Item movements will appear here.</p>
</div>
```

#### Pagination
- Show 10 rows by default
- "View All" button links to `/logs` page
- shadcn `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableCell`

---

## 4. Stock Health Chart — ADD NEW SECTION

Add a new section below the stat cards: **"Stock Overview"**

### Chart: Category Stock Bar Chart
- X-axis: Categories (Resistors, Capacitors, ICs, Tools, etc.)
- Y-axis: Total quantity in stock
- Color: Green bar = healthy, Amber = approaching min, Red = below min
- Use `recharts` BarChart (already compatible with Next.js/shadcn)

```tsx
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

const getBarColor = (qty: number, min: number) => {
  if (qty === 0) return "#ef4444";      // red
  if (qty < min) return "#f59e0b";      // amber
  return "#22c55e";                     // green
};
```

### Chart: Top 5 Most-Used Products (this week)
- Horizontal bar chart
- Shows product name + quantity taken this week
- Helps admin see demand trends

---

## 5. System Status Panel — Upgrade

### Current
- Shows a single "All Good" green box

### Updated System Status
Show a list of status checks:

```
✅  Authentication (Keycloak)     Connected
✅  Database                      Healthy
✅  Email Service                 Active
⚠️  Low Stock Products            3 items need attention
✅  Overstock Alerts              None
```

Each row uses:
- `Badge` for status (green/amber/red)
- Link on warning rows to navigate to the relevant page

---

## 6. Quick Actions — ADD NEW SECTION

Add a "Quick Actions" card in the top-right area of the dashboard.

```
┌─────────────────────────────┐
│  Quick Actions               │
│                             │
│  [+ Add Product]            │
│  [↓ Take Item]              │
│  [✉ Invite Member]          │
│  [📋 View All Logs]         │
└─────────────────────────────┘
```

Use shadcn `Button` with `variant="outline"` and icons from `lucide-react`.

---

## 7. Low Stock Alert Banner — ADD

If `lowStockCount > 0`, show a dismissible alert banner at the top of the dashboard content area:

```tsx
<Alert variant="destructive" className="mb-6">
  <AlertTriangle className="h-4 w-4" />
  <AlertTitle>Stock Alert</AlertTitle>
  <AlertDescription>
    {lowStockCount} product(s) are below minimum threshold.{" "}
    <Link href="/inventory?filter=low_stock" className="underline font-medium">
      View items →
    </Link>
  </AlertDescription>
</Alert>
```

Only show when there are active alerts. Use shadcn `Alert` component.

---

## 8. Header / Topbar — Upgrade

### Current
Breadcrumb: `IMS Mirai > Dashboard`

### Updated Topbar
```
[☰ Sidebar Toggle]   IMS Mirai > Dashboard        [🔔 Notifications]  [👤 Admin Avatar]
```

- **Notifications bell**: shows count badge if there are unread alerts
- **Avatar dropdown**: shows user name, role badge, and Logout button
- Use shadcn `DropdownMenu`, `Avatar`, `Badge`

---

## 9. Mobile Responsiveness

| Breakpoint | Layout |
|---|---|
| `< 768px` | Sidebar collapses to hamburger menu. Cards stack to 1 column. Chart hides or shrinks. |
| `768px – 1024px` | 2-column card grid. Sidebar is collapsible icon rail. |
| `> 1024px` | Full 3-column card grid, expanded sidebar, charts visible. |

Use Tailwind responsive prefixes: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`.

---

## 10. Data Fetching Pattern

Each dashboard section should fetch independently using React `Suspense` + `Skeleton` so the page loads progressively.

```tsx
// app/(dashboard)/dashboard/page.tsx

import { Suspense } from "react";
import { StatCards } from "@/components/dashboard/StatCards";
import { RecentTransactions } from "@/components/dashboard/RecentTransactions";
import { StockChart } from "@/components/dashboard/StockChart";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardPage() {
  return (
    <div className="space-y-6 p-6">
      <Suspense fallback={<StatCardsSkeleton />}>
        <StatCards />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <StockChart />
      </Suspense>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Suspense fallback={<Skeleton className="h-80 w-full" />}>
            <RecentTransactions />
          </Suspense>
        </div>
        <div className="space-y-4">
          <QuickActions />
          <SystemStatus />
        </div>
      </div>
    </div>
  );
}
```

---

## 11. File Structure for Dashboard Components

```
components/
└── dashboard/
    ├── StatCards.tsx           ← 6 metric cards
    ├── StatCardsSkeleton.tsx   ← loading skeleton
    ├── RecentTransactions.tsx  ← upgraded table
    ├── StockChart.tsx          ← category bar chart
    ├── TopProductsChart.tsx    ← horizontal bar chart
    ├── SystemStatus.tsx        ← status checklist
    ├── QuickActions.tsx        ← quick action buttons
    └── LowStockBanner.tsx      ← dismissible alert

app/(dashboard)/
└── dashboard/
    └── page.tsx                ← server component, layout orchestration
```

---

## 12. API Endpoints Needed for Dashboard

| Data | Endpoint | Method |
|---|---|---|
| Stat counts | `/api/dashboard/stats` | GET |
| Recent transactions (10) | `/api/transactions?limit=10` | GET |
| Category stock totals | `/api/dashboard/stock-by-category` | GET |
| Top 5 products this week | `/api/dashboard/top-products` | GET |
| Low stock alert count | `/api/alerts?type=LOW_STOCK` | GET |
| Active members count | `/api/users?role=MEMBER&isActive=true` | GET |

---

## Implementation Priority

| Priority | Item | Effort |
|---|---|---|
| 🔴 High | Sidebar with full navigation | Small |
| 🔴 High | 6-card stat grid with trends | Medium |
| 🔴 High | Low stock alert banner | Small |
| 🟡 Medium | Upgraded transactions table with filters | Medium |
| 🟡 Medium | Quick actions panel | Small |
| 🟡 Medium | Upgraded system status | Small |
| 🟢 Low | Stock health bar chart | Medium |
| 🟢 Low | Top products chart | Medium |
| 🟢 Low | Topbar with notifications + avatar | Medium |
