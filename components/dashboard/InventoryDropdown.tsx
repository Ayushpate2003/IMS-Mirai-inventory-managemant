'use client'

import { useState } from 'react'
import { Package, ChevronDown, LayoutGrid, CalendarDays, Tag } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

const inventoryLinks = [
  {
    label: 'All Products',
    href: '/inventory',
    icon: LayoutGrid,
    description: 'View and manage all stock',
  },
  {
    label: 'Calendar View',
    href: '/inventory/calendar',
    icon: CalendarDays,
    description: 'Audit log by date',
  },
  {
    label: 'Categories',
    href: '/categories',
    icon: Tag,
    description: 'Manage product categories',
  },
]

export function InventoryDropdown() {
  const [open, setOpen] = useState(false)

  return (
    <div className="relative w-full">
      {/* Trigger Button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'w-full flex items-center justify-between gap-2 rounded-lg border bg-background px-4 py-3 text-sm font-semibold shadow-sm transition-all',
          'hover:bg-accent hover:text-accent-foreground focus:outline-none focus:ring-2 focus:ring-ring',
          open && 'bg-accent text-accent-foreground'
        )}
      >
        <div className="flex items-center gap-2">
          <Package className="h-4 w-4 shrink-0" />
          <span>Inventory</span>
        </div>
        <ChevronDown
          className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200', open && 'rotate-180')}
        />
      </button>

      {/* Dropdown Panel */}
      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 rounded-lg border bg-popover shadow-lg ring-1 ring-black/5 dark:ring-white/10 overflow-hidden">
          {inventoryLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              <link.icon className="h-4 w-4 shrink-0 text-muted-foreground" />
              <div className="flex flex-col">
                <span className="font-medium leading-tight">{link.label}</span>
                <span className="text-[11px] text-muted-foreground">{link.description}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
