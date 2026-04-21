'use client'

import * as React from 'react'
import {
  LayoutDashboard,
  Package,
  History,
  Users,
  Bell,
  Settings,
  LogOut,
  ChevronDown,
  MoreHorizontal,
  PackagePlus,
  ArrowUpDown,
  CalendarDays,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react'

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  SidebarSeparator,
} from '@/components/ui/sidebar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useKeycloak } from '@/lib/keycloak/context'

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  user: {
    email: string
    name: string
    role: 'admin' | 'user'
    image?: string
  }
}

export function AppSidebar({ user, ...props }: AppSidebarProps) {
  const router = useRouter()
  const { logout: kcLogout } = useKeycloak()

  const handleLogout = async () => {
    await kcLogout()
    router.push('/login')
    router.refresh()
  }

  type SimpleNavItem = {
    title: string
    url: string
    icon?: React.ComponentType<{ className?: string }>
    isActive?: boolean
  }

  type CollapsibleNavSection = {
    type: 'collapsible'
    id: 'inventory' | 'audit' | 'admin'
    title: string
    icon: React.ComponentType<{ className?: string }>
    items: { title: string; url: string; icon?: React.ComponentType<{ className?: string }> }[]
  }

  type SimpleNavGroup = {
    type: 'simple'
    label: string
    items: SimpleNavItem[]
  }

  type NavSection = SimpleNavGroup | CollapsibleNavSection

  const shortcuts = [
    {
      title: 'Take Item',
      url: '/inventory',
      icon: ArrowUpDown,
    },
    {
      title: 'Calendar View',
      url: '/inventory/calendar',
      icon: CalendarDays,
    },
    {
      title: 'Add Product',
      url: '/inventory/new',
      icon: PackagePlus,
    },
    ...(user.role === 'admin' ? [
      {
        title: 'Invite Team',
        url: '/admin/invites',
        icon: Users,
      },
    ] : []),
  ]

  const navSections: NavSection[] = [
    {
      type: 'simple',
      label: 'Main',
      items: [
        {
          title: 'Dashboard',
          url: '/dashboard',
          icon: LayoutDashboard,
          isActive: true,
        },
        {
          title: 'Intelligence',
          url: '/analytics',
          icon: TrendingUp,
        },
      ],
    },
    {
      type: 'collapsible',
      id: 'inventory',
      title: 'Inventory',
      icon: Package,
      items: [
        { title: 'All Products', url: '/inventory' },
        { title: 'Calendar View', url: '/inventory/calendar' },
        { title: 'Categories', url: '/categories' },
        { title: 'New Product', url: '/inventory/new' },
      ],
    },
    {
      type: 'collapsible',
      id: 'audit',
      title: 'Audit & Records',
      icon: History,
      items: [
        { title: 'Recent Usage', url: '/transactions' },
        ...(user.role === 'admin'
          ? [{ title: 'Manual Adjustment', url: '/transactions/adjust' }]
          : []),
      ],
    },
    ...(user.role === 'admin'
      ? [
          {
            type: 'collapsible' as const,
            id: 'admin' as const,
            title: 'System Admin',
            icon: Users,
            items: [
              { title: 'Manage Users', url: '/admin/users' },
              { title: 'Approval Inbox', url: '/admin/requests', icon: Package },
              { title: 'Security Audit', url: '/admin/audit', icon: ShieldCheck },
              { title: 'Invites', url: '/admin/invites' },
              { title: 'Stock Alerts', url: '/admin/alerts', icon: Bell },
            ],
          },
        ]
      : []),
  ]

  const pathname = usePathname()

  const inventoryActive =
    pathname.startsWith('/inventory') || pathname.startsWith('/categories')
  const auditActive = pathname.startsWith('/transactions')
  const adminActive = pathname.startsWith('/admin')

  // Default open so section links stay visible; users can collapse a section if they want.
  const [inventoryOpen, setInventoryOpen] = React.useState(true)
  const [auditOpen, setAuditOpen] = React.useState(true)
  const [adminOpen, setAdminOpen] = React.useState(true)

  React.useEffect(() => {
    if (inventoryActive) setInventoryOpen(true)
  }, [inventoryActive])

  React.useEffect(() => {
    if (auditActive) setAuditOpen(true)
  }, [auditActive])

  React.useEffect(() => {
    if (adminActive) setAdminOpen(true)
  }, [adminActive])

  const collapsibleOpenState = (
    id: CollapsibleNavSection['id']
  ): [boolean, (open: boolean) => void] => {
    if (id === 'inventory') return [inventoryOpen, setInventoryOpen]
    if (id === 'audit') return [auditOpen, setAuditOpen]
    return [adminOpen, setAdminOpen]
  }

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground" asChild>
              <Link href="/dashboard">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Package className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold uppercase tracking-wider text-xs opacity-80">IMS Mirai</span>
                  <span className="truncate text-xs">Inventory System</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {/* Quick Access Shortcuts */}
        <SidebarGroup>
          <SidebarGroupLabel>Quick Access</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {shortcuts.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild tooltip={item.title}>
                    <Link href={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        {/* Main Navigation Groups */}
        {navSections.map((section) => {
          if (section.type === 'simple') {
            return (
              <SidebarGroup key={section.label}>
                <SidebarGroupLabel>{section.label}</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {section.items.map((item) => (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                          asChild
                          tooltip={item.title}
                          isActive={item.isActive}
                        >
                          <Link href={item.url}>
                            {item.icon && <item.icon />}
                            <span>{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )
          }

          const [open, setOpen] = collapsibleOpenState(section.id)
          const SectionIcon = section.icon

          const activeSubUrl = [...section.items]
            .sort((a, b) => b.url.length - a.url.length)
            .find(
              (s) =>
                pathname === s.url ||
                (s.url !== '/' && pathname.startsWith(`${s.url}/`))
            )?.url

          return (
            <SidebarGroup key={section.id}>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      className="text-xs font-medium text-sidebar-foreground"
                    >
                      <button
                        type="button"
                        onClick={() => setOpen(!open)}
                        aria-expanded={open}
                      >
                        <SectionIcon className="size-4 shrink-0" />
                        <span className="truncate">{section.title}</span>
                        <ChevronDown
                          className={cn(
                            'ml-auto size-4 shrink-0 transition-transform duration-200',
                            open && 'rotate-180'
                          )}
                        />
                      </button>
                    </SidebarMenuButton>
                    {open ? (
                      <SidebarMenuSub>
                        {section.items.map((subItem) => {
                          const subActive = activeSubUrl === subItem.url
                          return (
                            <SidebarMenuSubItem key={subItem.title}>
                              <SidebarMenuSubButton
                                asChild
                                isActive={subActive}
                              >
                                <Link href={subItem.url}>
                                  {subItem.icon && <subItem.icon />}
                                  <span className="font-semibold">
                                    {subItem.title}
                                  </span>
                                </Link>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          )
                        })}
                      </SidebarMenuSub>
                    ) : null}
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          )
        })}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground">
                  <Avatar className="h-8 w-8 rounded-lg">
                    <AvatarImage src={user.image} alt={user.name} />
                    <AvatarFallback className="rounded-lg capitalize">{user.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">{user.name}</span>
                    <span className="truncate text-xs opacity-60 font-mono uppercase">{user.role}</span>
                  </div>
                  <MoreHorizontal className="ml-auto size-4" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg" side="bottom" align="end" sideOffset={4}>
                <DropdownMenuLabel className="p-0 font-normal">
                  <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                    <Avatar className="h-8 w-8 rounded-lg">
                      <AvatarImage src={user.image} alt={user.name} />
                      <AvatarFallback className="rounded-lg capitalize">{user.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-semibold">{user.name}</span>
                      <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push('/settings')}>
                  <Settings className="mr-2 size-4" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-destructive" onClick={handleLogout}>
                  <LogOut className="mr-2 size-4" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
