import { createClient } from '@/lib/supabase/server'
import { CreateProductForm } from './create-product-form'
import { requireItemCreator } from '@/lib/auth/session'

export default async function NewProductPage() {
  await requireItemCreator()
  const supabase = await createClient()
  const { data: categories } = await supabase.from('categories').select('*').order('name')

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Add New Product</h1>
        <p className="text-muted-foreground">Create a new item in your inventory.</p>
      </div>
      <CreateProductForm categories={categories || []} />
    </div>
  )
}
