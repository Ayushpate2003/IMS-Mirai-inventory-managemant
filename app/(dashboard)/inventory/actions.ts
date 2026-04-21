'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import * as z from 'zod'

import { requireAdmin, requireItemCreator } from '@/lib/auth/session'
import { sanitizeNullableText, sanitizeText } from '@/lib/security/sanitize'

const productSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  sku: z.string().min(1, 'SKU is required'),
  description: z.string().optional(),
  quantity: z.number().int().min(0, 'Quantity cannot be negative'),
  unit: z.string().default('pcs'),
  min_threshold: z.number().int().min(0),
  max_threshold: z.number().int().min(1),
  category_id: z.string().uuid('Category is required'),
  image_url: z.string().optional().nullable(),
  ai_generated: z.boolean().default(false),
})

import { logAudit } from '@/lib/audit'

function sanitizeProductData(data: z.infer<typeof productSchema>) {
  return {
    ...data,
    name: sanitizeText(data.name, 120),
    sku: sanitizeText(data.sku, 64),
    description: sanitizeNullableText(data.description, 1000),
    unit: sanitizeText(data.unit, 20) || 'pcs',
    image_url: sanitizeNullableText(data.image_url, 2048),
  }
}

export async function createProduct(data: z.infer<typeof productSchema>) {
  await requireItemCreator()
  const supabase = await createClient()
  const sanitizedData = sanitizeProductData(data)
  
  const { data: product, error } = await supabase
    .from('products')
    .insert(sanitizedData)
    .select('id')
    .single()

  if (error) throw new Error(error.message)
  
  await logAudit({
    action: 'CREATE_PRODUCT',
    entityType: 'product',
    entityId: product.id,
    metadata: sanitizedData
  })

  revalidatePath('/inventory')
  revalidatePath('/dashboard')
}

export async function updateProduct(id: string, data: Partial<z.infer<typeof productSchema>>) {
  await requireAdmin()
  const supabase = await createClient()
  const sanitizedData = {
    ...data,
    ...(typeof data.name === 'string' ? { name: sanitizeText(data.name, 120) } : {}),
    ...(typeof data.sku === 'string' ? { sku: sanitizeText(data.sku, 64) } : {}),
    ...(typeof data.description === 'string'
      ? { description: sanitizeNullableText(data.description, 1000) }
      : {}),
    ...(typeof data.unit === 'string' ? { unit: sanitizeText(data.unit, 20) } : {}),
    ...(typeof data.image_url === 'string'
      ? { image_url: sanitizeNullableText(data.image_url, 2048) }
      : {}),
  }
  
  const { error } = await supabase
    .from('products')
    .update(sanitizedData)
    .eq('id', id)

  if (error) throw new Error(error.message)
  
  await logAudit({
    action: 'UPDATE_PRODUCT',
    entityType: 'product',
    entityId: id,
    metadata: sanitizedData
  })

  revalidatePath('/inventory')
  revalidatePath('/dashboard')
}

export async function deleteProduct(id: string) {
  await requireAdmin()
  const supabase = await createClient()
  
  // Soft delete
  const { error } = await supabase
    .from('products')
    .update({ is_deleted: true })
    .eq('id', id)

  if (error) throw new Error(error.message)
  
  await logAudit({
    action: 'DELETE_PRODUCT',
    entityType: 'product',
    entityId: id
  })

  revalidatePath('/inventory')
  revalidatePath('/dashboard')
}
