'use server'

import { createClient } from '@/lib/supabase/server'
import { startOfDay, subDays, format, eachDayOfInterval } from 'date-fns'

export async function getConsumptionStats(days: number = 30) {
  const supabase = await createClient()
  const startDate = subDays(new Date(), days)

  // 1. Fetch transactions of type 'take' in the last X days
  const { data: transactions, error } = await supabase
    .from('transactions')
    .select('created_at, quantity')
    .eq('action_type', 'take')
    .gte('created_at', startDate.toISOString())

  if (error) throw new Error(error.message)

  // 2. Group by day
  const dailyData = eachDayOfInterval({
    start: startDate,
    end: new Date()
  }).map(day => {
    const dayStr = format(day, 'yyyy-MM-dd')
    const total = transactions
      .filter(t => format(new Date(t.created_at), 'yyyy-MM-dd') === dayStr)
      .reduce((sum, t) => sum + t.quantity, 0)

    return {
      date: format(day, 'MMM dd'),
      total
    }
  })

  // 3. Category Breakdown
  const { data: catBreakdown } = await supabase
    .from('transactions')
    .select(`
      quantity,
      product:products(
        category:categories(name)
      )
    `)
    .eq('action_type', 'take')
    .gte('created_at', startDate.toISOString())

  const categoriesMap: Record<string, number> = {}
  catBreakdown?.forEach(t => {
    const catName = (t.product as any)?.category?.name || 'Uncategorized'
    categoriesMap[catName] = (categoriesMap[catName] || 0) + t.quantity
  })

  const categoryStats = Object.entries(categoriesMap).map(([name, total]) => ({
    name,
    total
  })).sort((a, b) => b.total - a.total)

  return {
    dailyData,
    categoryStats
  }
}

export async function getInventoryHealth() {
  const supabase = await createClient()

  const { data: products } = await supabase
    .from('products')
    .select('id, quantity, min_threshold, max_threshold')
    .eq('is_deleted', false)

  const stats = {
    healthy: 0,
    lowStock: 0,
    outOfStock: 0,
    overStock: 0,
    totalItems: products?.length || 0
  }

  products?.forEach(p => {
    if (p.quantity === 0) stats.outOfStock++
    else if (p.quantity < p.min_threshold) stats.lowStock++
    else if (p.quantity > p.max_threshold) stats.overStock++
    else stats.healthy++
  })

  return stats
}
