'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { getSession } from '@/lib/auth/session'
import { sendStockAlertEmail } from '@/lib/mailer'

/**
 * Records a transaction and updates product stock level.
 * Handles 'take', 'admin_add', 'admin_remove', 'return', 'replace'.
 */
export async function recordTransaction(data: {
  product_id: string
  quantity: number
  purpose: string
  action_type: 'take' | 'admin_add' | 'admin_remove' | 'return' | 'replace'
  note?: string
  createdAt?: Date
}) {
  const { profile } = await getSession()
  const supabase = await createClient()

  // 1. Fetch current product status
  const { data: product, error: fetchError } = await supabase
    .from('products')
    .select('name, quantity, min_threshold, max_threshold, is_deleted')
    .eq('id', data.product_id)
    .single()

  if (fetchError || !product) throw new Error('Product not found')
  if (product.is_deleted) throw new Error('Product is deleted')

  // 2. Validate stock for 'take' action
  if (data.action_type === 'take' && product.quantity < data.quantity) {
    throw new Error(`Insufficient stock. Only ${product.quantity} available.`)
  }

  // 3. Create Transaction record
  const { error: txError } = await supabase
    .from('transactions')
    .insert({
      product_id: data.product_id,
      user_id: profile.id,
      quantity: data.quantity,
      purpose: data.purpose,
      action_type: data.action_type,
      note: data.note,
      created_at: data.createdAt?.toISOString() || undefined,
    })

  if (txError) throw new Error(`Failed to record transaction: ${txError.message}`)

  // 4. Update Product quantity
  const isDeduction = ['take', 'admin_remove', 'replace'].includes(data.action_type)
  const newQuantity = isDeduction
    ? product.quantity - data.quantity
    : product.quantity + data.quantity

  const { error: updateError } = await supabase
    .from('products')
    .update({ quantity: Math.max(0, newQuantity) })
    .eq('id', data.product_id)

  if (updateError) throw new Error(`Failed to update stock: ${updateError.message}`)

  // 5. Check if stock alert needs to be created or removed
  const adminEmail = process.env.KEYCLOAK_ADMIN_EMAIL

  if (newQuantity < product.min_threshold) {
    const { data: alert } = await supabase
      .from('stock_alerts')
      .upsert({ 
        product_id: data.product_id, 
        alert_type: 'low_stock' 
      }, { onConflict: 'product_id' })
      .select()
      .single()

    // Send email only on first alert creation or if admin email exists
    if (adminEmail) {
      await sendStockAlertEmail(adminEmail, product.name, 'low_stock', newQuantity, product.min_threshold)
    }
  } else if (newQuantity > product.max_threshold) {
    await supabase
      .from('stock_alerts')
      .upsert({ 
        product_id: data.product_id, 
        alert_type: 'overstock' 
      }, { onConflict: 'product_id' })
    
    if (adminEmail) {
      await sendStockAlertEmail(adminEmail, product.name, 'overstock', newQuantity, product.max_threshold)
    }
  } else {
    // Remove alert if stock is now within healthy range
    await supabase
      .from('stock_alerts')
      .delete()
      .eq('product_id', data.product_id)
  }

  revalidatePath('/inventory')
  revalidatePath('/dashboard')
  revalidatePath('/transactions')
}
