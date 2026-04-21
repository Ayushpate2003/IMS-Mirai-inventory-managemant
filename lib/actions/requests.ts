'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { getSession } from '@/lib/auth/session'
import { logAudit } from '@/lib/audit'

export async function createInventoryRequest(data: {
  product_id: string
  quantity: number
  purpose: string
}) {
  const { profile } = await getSession()
  const supabase = await createClient()

  // 1. Fetch current product status (to ensure it exists and has enough stock ideally, though we check again at approval)
  const { data: product, error: fetchError } = await supabase
    .from('products')
    .select('name, quantity, is_deleted')
    .eq('id', data.product_id)
    .single()

  if (fetchError || !product) throw new Error('Product not found')
  if (product.is_deleted) throw new Error('Product is deleted')

  // 2. Create the request
  const { data: request, error: reqError } = await supabase
    .from('inventory_requests')
    .insert({
      product_id: data.product_id,
      user_id: profile.id,
      quantity: data.quantity,
      purpose: data.purpose,
      status: 'pending'
    })
    .select('id')
    .single()

  if (reqError) throw new Error(`Failed to create request: ${reqError.message}`)

  // 3. Log Audit (Optional stage log)
  await logAudit({
    action: 'CREATE_PRODUCT', // Reuse or add REQUEST_CREATED
    entityType: 'request',
    entityId: request.id,
    metadata: { product_id: data.product_id, quantity: data.quantity }
  })

  revalidatePath('/inventory')
  revalidatePath('/dashboard')
}

export async function processInventoryRequest(id: string, status: 'approved' | 'rejected', adminNote?: string) {
  const { profile } = await getSession()
  if (profile.role !== 'admin') throw new Error('Unauthorized')
  
  const supabase = await createClient()

  // 1. Get request details
  const { data: request, error: fetchError } = await supabase
    .from('inventory_requests')
    .select(`
      *,
      product:products(id, name, quantity, unit, is_deleted)
    `)
    .eq('id', id)
    .single()

  if (fetchError || !request) throw new Error('Request not found')
  if (request.status !== 'pending') throw new Error('Request already processed')

  if (status === 'approved') {
    // 2. Validate stock again
    if (request.product.quantity < request.quantity) {
      throw new Error(`Insufficient stock. Only ${request.product.quantity} available.`)
    }

    // 3. Create Transaction (This is where the actual stock deduction happens)
    const { error: txError } = await supabase
      .from('transactions')
      .insert({
        product_id: request.product_id,
        user_id: request.user_id,
        quantity: request.quantity,
        purpose: request.purpose,
        action_type: 'take',
        note: `Approved by ${profile.name}. ${adminNote || ''}`
      })

    if (txError) throw new Error(`Failed to record transaction: ${txError.message}`)

    // 4. Update Product quantity
    const { error: updateError } = await supabase
      .from('products')
      .update({ quantity: request.product.quantity - request.quantity })
      .eq('id', request.product_id)

    if (updateError) throw new Error(`Failed to update stock: ${updateError.message}`)
  }

  // 5. Update Request record
  const { error: reqError } = await supabase
    .from('inventory_requests')
    .update({
      status,
      admin_note: adminNote,
      processed_at: new Date().toISOString(),
      processed_by: profile.id
    })
    .eq('id', id)

  if (reqError) throw new Error(`Failed to update request: ${reqError.message}`)

  // 6. Log Audit
  await logAudit({
    action: status === 'approved' ? 'APPROVE_REQUEST' : 'REJECT_REQUEST',
    entityType: 'request',
    entityId: id,
    metadata: { adminNote }
  })

  revalidatePath('/admin/requests')
  revalidatePath('/inventory')
  revalidatePath('/dashboard')
}
