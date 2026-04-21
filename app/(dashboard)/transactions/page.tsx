import { createClient } from '@/lib/supabase/server'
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
import { formatDistanceToNow, format } from 'date-fns'
import { History, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'

export default async function TransactionsPage() {
  const supabase = await createClient()
  
  const { data: transactions } = await supabase
    .from('transactions')
    .select(`
      id,
      quantity,
      purpose,
      note,
      action_type,
      created_at,
      product:products(name, sku, unit),
      user:profiles(name, email)
    `)
    .order('created_at', { ascending: false })
    .limit(100)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Usage Logs</h1>
        <p className="text-muted-foreground">Historical records of all inventory movements.</p>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Filter by product or user..."
            className="pl-8"
          />
        </div>
      </div>

      <Card className="shadow-sm">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>User / Purpose</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions?.map((tx) => (
                <TableRow key={tx.id} className="group">
                  <TableCell className="whitespace-nowrap">
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">
                        {formatDistanceToNow(new Date(tx.created_at), { addSuffix: true })}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(tx.created_at), 'MMM d, HH:mm')}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-semibold">{tx.product?.name}</span>
                      <span className="text-xs text-muted-foreground font-mono">{tx.product?.sku}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={
                      tx.action_type === 'take' ? 'outline' : 
                      tx.action_type === 'admin_add' ? 'secondary' : 'default'
                    } className="capitalize uppercase text-[10px] tracking-wider">
                      {tx.action_type.replace('_', ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className={`font-mono font-bold ${tx.action_type === 'take' ? 'text-destructive' : 'text-green-600'}`}>
                      {tx.action_type === 'take' || tx.action_type === 'admin_remove' ? '-' : '+'}{tx.quantity}
                    </span>
                    <span className="text-xs text-muted-foreground ml-1">{tx.product?.unit}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col max-w-xs md:max-w-sm">
                      <span className="text-sm font-medium">{tx.user?.name}</span>
                      <span className="text-xs text-muted-foreground italic truncate" title={tx.purpose}>
                        "{tx.purpose}"
                      </span>
                      {tx.note && (
                        <span className="text-[10px] text-zinc-500 bg-zinc-100 dark:bg-zinc-800 rounded px-1 w-fit mt-1">
                          Admin Note: {tx.note}
                        </span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {transactions?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                    No transactions found.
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
