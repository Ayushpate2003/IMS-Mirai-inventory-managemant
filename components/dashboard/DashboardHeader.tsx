import { getDashboardStats } from '@/lib/actions/dashboard'
import { LowStockBanner } from './LowStockBanner'

export async function DashboardHeader() {
  const { lowStockCount } = await getDashboardStats()

  return <LowStockBanner count={lowStockCount} />
}
