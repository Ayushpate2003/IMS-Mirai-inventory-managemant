import { Suspense } from 'react'
import { StatCards } from '@/components/dashboard/StatCards'
import { StatCardsSkeleton } from '@/components/dashboard/StatCardsSkeleton'
import { RecentTransactions } from '@/components/dashboard/RecentTransactions'
import { StockOverview } from '@/components/dashboard/StockOverview'
import { QuickActions } from '@/components/dashboard/QuickActions'
import { SystemStatusContainer } from '@/components/dashboard/SystemStatusContainer'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { Skeleton } from '@/components/ui/skeleton'

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Real-time overview of your warehouse, activities, and system health.
        </p>
      </div>

      <Suspense fallback={null}>
        <DashboardHeader />
      </Suspense>

      <Suspense fallback={<StatCardsSkeleton />}>
        <StatCards />
      </Suspense>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Suspense fallback={<Skeleton className="h-[400px] w-full rounded-xl" />}>
            <StockOverview />
          </Suspense>
          
          <Suspense fallback={<Skeleton className="h-[400px] w-full rounded-xl" />}>
            <RecentTransactions />
          </Suspense>
        </div>

        <div className="space-y-6">
          <QuickActions />
          
          <Suspense fallback={<Skeleton className="h-[300px] w-full rounded-xl" />}>
            <SystemStatusContainer />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
