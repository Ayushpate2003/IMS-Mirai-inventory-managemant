import { createClient } from '@/lib/supabase/server'
import { SystemStatus } from './SystemStatus'

export async function SystemStatusContainer() {
  const supabase = await createClient()

  const { data: products } = await supabase
    .from('products')
    .select('id, quantity, min_threshold')
    .eq('is_deleted', false)

  const lowStockCount = products?.filter(p => p.quantity < p.min_threshold).length || 0

  return <SystemStatus lowStockCount={lowStockCount} />
}
