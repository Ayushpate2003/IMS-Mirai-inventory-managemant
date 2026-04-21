import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  Package, 
  AlertTriangle, 
  XCircle, 
  ArrowLeftRight, 
  Clock, 
  Users,
  TrendingUp,
  TrendingDown
} from 'lucide-react'
import { startOfDay, subDays } from 'date-fns'
import { cn } from '@/lib/utils'

interface StatCardProps {
  title: string
  value: number
  description: string
  icon: any
  trend?: number
  color: string
}

function StatCard({ title, value, description, icon: Icon, trend, color }: StatCardProps) {
  return (
    <Card className="shadow-sm hover:shadow-md transition-shadow cursor-default group">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">
          {title}
        </CardTitle>
        <Icon className={cn("h-4 w-4", color)} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold tracking-tight">{value.toLocaleString()}</div>
        <div className="flex flex-col gap-1 mt-1">
          <p className="text-xs text-muted-foreground">
            {description}
          </p>
          {trend !== undefined && (
            <div className={cn(
              "flex items-center text-xs font-medium",
              trend > 0 ? "text-green-600" : trend < 0 ? "text-red-600" : "text-muted-foreground"
            )}>
              {trend > 0 ? <TrendingUp className="mr-1 h-3 w-3" /> : trend < 0 ? <TrendingDown className="mr-1 h-3 w-3" /> : null}
              {trend > 0 ? '+' : ''}{trend}% vs last week
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

import { getDashboardStats } from '@/lib/actions/dashboard'

export async function StatCards() {
  const statsData = await getDashboardStats()

  const stats = [
    {
      title: 'Total Products',
      value: statsData.totalProducts,
      description: 'Active items in catalog',
      icon: Package,
      color: 'text-blue-500',
    },
    {
      title: 'Low Stock Alerts',
      value: statsData.actualLowStockCount,
      description: 'Items below min safety',
      icon: AlertTriangle,
      color: 'text-amber-500',
    },
    {
      title: 'Out of Stock',
      value: statsData.outOfStockCount,
      description: 'Critical availability alert',
      icon: XCircle,
      color: 'text-red-500',
    },
    {
      title: 'Total Movements',
      value: statsData.totalTransactions,
      description: 'All-time warehouse logs',
      icon: ArrowLeftRight,
      trend: statsData.txTrend,
      color: 'text-green-500',
    },
    {
      title: 'Logs Today',
      value: statsData.transactionsToday,
      description: 'Activity in last 24h',
      icon: Clock,
      color: 'text-purple-500',
    },
    {
      title: 'Active Members',
      value: statsData.activeMembers,
      description: 'Authorized system users',
      icon: Users,
      color: 'text-indigo-500',
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {stats.map((stat) => (
        <StatCard key={stat.title} {...stat} />
      ))}
    </div>
  )
}
