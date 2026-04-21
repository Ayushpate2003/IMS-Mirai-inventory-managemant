import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { PackagePlus, ArrowDownToLine, UserPlus, ClipboardList } from 'lucide-react'
import Link from 'next/link'
import { InventoryDropdown } from './InventoryDropdown'

export function QuickActions() {
  const actions = [
    {
      title: 'Add Product',
      icon: PackagePlus,
      href: '/inventory/new',
      variant: 'default' as const,
      description: 'Add new items to catalog'
    },
    {
      title: 'Take Item',
      icon: ArrowDownToLine,
      href: '/inventory',
      variant: 'outline' as const,
      description: 'Record stock withdrawal'
    },
    {
      title: 'Invite User',
      icon: UserPlus,
      href: '/admin/invites',
      variant: 'outline' as const,
      description: 'Add team members'
    },
    {
      title: 'View All Logs',
      icon: ClipboardList,
      href: '/transactions',
      variant: 'ghost' as const,
      description: 'Full audit history'
    }
  ]

  return (
    <Card className="shadow-sm">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Quick Actions</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        <InventoryDropdown />
        {actions.map((action) => (
          <Button
            key={action.title}
            variant={action.variant}
            className="w-full justify-start h-auto py-3 px-4 flex flex-col items-start gap-0.5"
            asChild
          >
            <Link href={action.href}>
              <div className="flex items-center gap-2 w-full">
                <action.icon className="h-4 w-4 shrink-0" />
                <span className="font-semibold text-sm">{action.title}</span>
              </div>
              <span className="text-[11px] font-normal opacity-70 ml-6">
                {action.description}
              </span>
            </Link>
          </Button>
        ))}
      </CardContent>
    </Card>
  )
}
