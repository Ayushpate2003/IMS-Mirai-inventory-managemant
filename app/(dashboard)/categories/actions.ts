'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

import { getSession, requireAdmin } from '@/lib/auth/session'

import { logAudit } from '@/lib/audit'

export async function createCategory(name: string, description?: string, governanceType: 'none' | 'admin_approval' = 'none') {
  await requireAdmin()
  const supabase = await createClient()

  const { data: category, error } = await supabase
    .from('categories')
    .insert({ name, description, governance_type: governanceType })
    .select('id')
    .single()

  if (error) throw new Error(error.message)
  
  await logAudit({
    action: 'CREATE_CATEGORY',
    entityType: 'category',
    entityId: category.id,
    metadata: { name, description, governanceType }
  })

  revalidatePath('/categories')
}

export async function updateCategory(id: string, data: { name?: string, description?: string, governance_type?: 'none' | 'admin_approval' }) {
  await requireAdmin()
  const supabase = await createClient()

  const { error } = await supabase
    .from('categories')
    .update(data)
    .eq('id', id)

  if (error) throw new Error(error.message)
  
  await logAudit({
    action: 'UPDATE_CATEGORY',
    entityType: 'category',
    entityId: id,
    metadata: data
  })

  revalidatePath('/categories')
}

export async function deleteCategory(id: string) {
  await requireAdmin()
  const supabase = await createClient()

  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', id)

  if (error) throw new Error(error.message)
  
  await logAudit({
    action: 'DELETE_CATEGORY',
    entityType: 'category',
    entityId: id
  })

  revalidatePath('/categories')
}
