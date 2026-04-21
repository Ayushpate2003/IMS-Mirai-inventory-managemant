import { createClient } from '@/lib/supabase/server'
import { getSession } from '@/lib/auth/session'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Search, Filter, Plus } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ProductForm } from './product-form'
import { ProductActions } from './product-actions'
import { ProductActionDialog } from './product-action-dialog'

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>
}) {
  const resolvedSearchParams = await searchParams;
  const supabase = await createClient()
  
  let query = supabase
    .from('products')
    .select(`
      *,
      category:categories(name)
    `)
    .eq('is_deleted', false)
    .order('name')

  if (resolvedSearchParams.q) {
    query = query.ilike('name', `%${resolvedSearchParams.q}%`)
  }

  if (resolvedSearchParams.category) {
    query = query.eq('category_id', resolvedSearchParams.category)
  }

  const { data: products } = await query
  const { data: categories } = await supabase.from('categories').select('*').order('name')
  
  const { profile } = await getSession()
  const isAdmin = profile?.role === 'admin'

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Inventory</h1>
          <p className="text-muted-foreground">Monitor and manage all warehouse products.</p>
        </div>
        <Button asChild>
          <Link href="/inventory/new">
            <Plus className="mr-2 h-4 w-4" /> Add Product
          </Link>
        </Button>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search products by name or SKU..."
            className="pl-8 max-w-sm"
          />
        </div>
        <div className="flex items-center gap-2">
           {/* Placeholder for Category Filter Dropdown */}
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Thresholds</TableHead>
                <TableHead className="w-[80px] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products?.map((product) => (
                <TableRow key={product.id}>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">{product.name}</span>
                      <span className="text-xs text-muted-foreground font-mono">{product.sku}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{product.category?.name}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                       <span className={product.quantity < product.min_threshold ? 'text-destructive font-bold' : ''}>
                         {product.quantity} {product.unit}
                       </span>
                       {product.quantity < product.min_threshold && (
                         <Badge variant="destructive" className="h-4 px-1 text-[10px]">LOW</Badge>
                       )}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    Min: {product.min_threshold} / Max: {product.max_threshold}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <ProductActionDialog 
                        product={{
                          id: product.id,
                          name: product.name,
                          quantity: product.quantity,
                          unit: product.unit,
                          governanceType: product.category?.governance_type
                        }} 
                        isAdmin={isAdmin}
                      />
                      <ProductActions product={product} isAdmin={isAdmin} categories={categories || []} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {products?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                    No products found in inventory.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
