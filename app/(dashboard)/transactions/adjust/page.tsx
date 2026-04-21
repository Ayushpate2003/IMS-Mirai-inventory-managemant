import Link from 'next/link'
import { format } from 'date-fns'
import { Settings2 } from 'lucide-react'

import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/auth/session'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { AdjustmentForm } from './adjust-form'

export default async function TransactionAdjustPage() {
  await requireAdmin()
  const supabase = await createClient()

  const { data: products } = await supabase
    .from('products')
    .select('id, name, sku, quantity, unit')
    .eq('is_deleted', false)
    .order('name')

  const { data: recentAdjustments } = await supabase
    .from('transactions')
    .select(`
      id,
      action_type,
      quantity,
      purpose,
      note,
      created_at,
      product:products(name, sku, unit),
      user:profiles(name, email)
    `)
    .in('action_type', ['admin_add', 'admin_remove', 'return', 'replace'])
    .order('created_at', { ascending: false })
    .limit(20)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Manual Stock Adjustment</h1>
          <p className="text-muted-foreground">
            Add or remove stock with a complete audit reason.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/transactions">View All Usage Logs</Link>
        </Button>
      </div>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings2 className="h-4 w-4" />
            New Adjustment
          </CardTitle>
          <CardDescription>
            This action updates product quantity and creates a permanent transaction record.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AdjustmentForm products={products || []} />
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Recent Manual Adjustments</CardTitle>
          <CardDescription>Last 20 admin stock changes.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>By</TableHead>
                <TableHead>Purpose</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentAdjustments?.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="text-xs text-muted-foreground">
                    {format(new Date(row.created_at), 'MMM d, yyyy HH:mm')}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">{row.product?.name}</span>
                      <span className="font-mono text-xs text-muted-foreground">{row.product?.sku}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="uppercase text-[10px] tracking-wider">
                      {row.action_type.replace('_', ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className={row.action_type === 'admin_remove' || row.action_type === 'replace' ? 'font-semibold text-destructive' : 'font-semibold text-emerald-600'}>
                      {row.action_type === 'admin_remove' || row.action_type === 'replace' ? '-' : '+'}
                      {row.quantity}
                    </span>
                    <span className="ml-1 text-xs text-muted-foreground">{row.product?.unit}</span>
                  </TableCell>
                  <TableCell className="text-sm">
                    {row.user?.name || row.user?.email || 'Unknown'}
                  </TableCell>
                  <TableCell className="max-w-md text-sm text-muted-foreground">
                    <span className="line-clamp-1" title={row.purpose || row.note || ''}>
                      {row.purpose}
                      {row.note ? ` | Note: ${row.note}` : ''}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
              {recentAdjustments?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    No manual adjustments recorded yet.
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
