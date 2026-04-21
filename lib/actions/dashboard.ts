'use server'

import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { startOfDay, subDays } from 'date-fns'

/**
 * Optimized dashboard data fetcher.
 * Memoized via React cache to prevent redundant queries across
 * multiple server components (e.g. Header and StatCards).
 */
export const getDashboardStats = cache(async () => {
  const supabase = await createClient()
  const today = startOfDay(new Date())
  const lastWeek = subDays(today, 7)
  const previousWeek = subDays(lastWeek, 7)

  // Fetch critical metrics in parallel
  const [
    { data: products },
    { count: totalTransactions },
    { count: transactionsToday },
    { count: transactionsThisWeek },
    { count: transactionsPrevWeek },
    { count: activeMembers },
  ] = await Promise.all([
    supabase.from('products').select('id, quantity, min_threshold').eq('is_deleted', false),
    supabase.from('transactions').select('*', { count: 'exact', head: true }),
    supabase.from('transactions')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', today.toISOString()),
    supabase.from('transactions')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', lastWeek.toISOString()),
    supabase.from('transactions')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', previousWeek.toISOString())
      .lt('created_at', lastWeek.toISOString()),
    supabase.from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'user'),
  ])

  const totalProducts = products?.length || 0
  const lowStockCount = products?.filter(p => p.quantity < p.min_threshold).length || 0
  const actualLowStockCount = products?.filter(p => p.quantity > 0 && p.quantity < p.min_threshold).length || 0
  const outOfStockCount = products?.filter(p => p.quantity === 0).length || 0

  // Calculate trend
  const txDiff = (transactionsThisWeek || 0) - (transactionsPrevWeek || 0)
  const txTrend = transactionsPrevWeek ? Math.round((txDiff / transactionsPrevWeek) * 100) : 0

  return {
    products,
    totalProducts,
    lowStockCount,
    actualLowStockCount,
    outOfStockCount,
    totalTransactions: totalTransactions || 0,
    transactionsToday: transactionsToday || 0,
    transactionsThisWeek: transactionsThisWeek || 0,
    activeMembers: activeMembers || 0,
    txTrend
  }
})
