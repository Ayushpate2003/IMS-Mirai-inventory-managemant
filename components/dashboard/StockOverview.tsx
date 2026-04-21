import { createClient } from '@/lib/supabase/server'
import { StockChart } from './StockChart'

export async function StockOverview() {
  const supabase = await createClient()

  // Fetch products with category names
  const { data: products } = await supabase
    .from('products')
    .select(`
      quantity,
      min_threshold,
      category:categories(name)
    `)
    .eq('is_deleted', false)

  // Aggregate by category
  const aggregation: Record<string, { name: string, quantity: number, minThreshold: number }> = {}

  products?.forEach(p => {
    const catName = p.category?.name || 'Uncategorized'
    if (!aggregation[catName]) {
      aggregation[catName] = {
        name: catName,
        quantity: 0,
        minThreshold: 0
      }
    }
    aggregation[catName].quantity += p.quantity
    aggregation[catName].minThreshold += p.min_threshold
  })

  const chartData = Object.values(aggregation).sort((a, b) => b.quantity - a.quantity)

  return <StockChart data={chartData} />
}
