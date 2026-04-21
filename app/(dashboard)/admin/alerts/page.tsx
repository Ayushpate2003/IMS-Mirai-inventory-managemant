import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/auth/session'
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
import { AlertTriangle, PackageSearch } from 'lucide-react'
import { format } from 'date-fns'
import { Button } from '@/components/ui/button'

export default async function AlertsPage() {
  await requireAdmin()
  const supabase = await createClient()
  
  const { data: alerts } = await supabase
    .from('stock_alerts')
    .select(`
      *,
      product:products(name, sku, quantity, unit, min_threshold)
    `)
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Stock Alerts</h1>
        <p className="text-muted-foreground">Monitor items that require immediate attention.</p>
      </div>

      <Card className="shadow-sm border-amber-200/50">
        <CardHeader className="bg-amber-50/50">
          <CardTitle className="flex items-center gap-2 text-amber-900">
            <AlertTriangle className="h-5 w-5" />
            Critical Stock Issues
          </CardTitle>
          <CardDescription className="text-amber-700">
            These products have fallen below their minimum stock threshold.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Current Stock</TableHead>
                <TableHead>Threshold</TableHead>
                <TableHead>Alert Triggered</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {alerts?.map((alert) => (
                <TableRow key={alert.id} className="hover:bg-amber-50/30">
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-semibold">{alert.product?.name}</span>
                      <span className="text-xs text-muted-foreground font-mono">{alert.product?.sku}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-destructive font-bold">
                      {alert.product?.quantity} {alert.product?.unit}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    Min: {alert.product?.min_threshold} {alert.product?.unit}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {format(new Date(alert.created_at), 'PPP')}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" asChild>
                      <a href={`/inventory`}>Restock</a>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {alerts?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center">
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <PackageSearch className="h-8 w-8 opacity-20" />
                      <p>All stock levels are within healthy limits.</p>
                    </div>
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
