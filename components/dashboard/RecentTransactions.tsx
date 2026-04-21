import { createClient } from '@/lib/supabase/server'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { formatDistanceToNow } from 'date-fns'
import { ArrowLeftRight, ChevronRight, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

export async function RecentTransactions() {
  const supabase = await createClient()

  const { data: transactions } = await supabase
    .from('transactions')
    .select(`
      id,
      quantity,
      purpose,
      action_type,
      created_at,
      product:products(name, sku, unit),
      user:profiles(name)
    `)
    .order('created_at', { ascending: false })
    .limit(8)

  return (
    <Card className="shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-4">
        <div className="space-y-1">
          <CardTitle className="text-base font-semibold">Latest Movements</CardTitle>
          <CardDescription>Real-time audit log of inventory activity.</CardDescription>
        </div>
        <Button variant="outline" size="sm" asChild className="hidden sm:flex">
          <Link href="/transactions">
            View All <ChevronRight className="ml-1 h-3 w-3" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[250px]">Product</TableHead>
              <TableHead className="hidden md:table-cell">Type</TableHead>
              <TableHead>Qty</TableHead>
              <TableHead className="hidden lg:table-cell">User</TableHead>
              <TableHead className="text-right">Time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions?.map((tx) => (
              <TableRow key={tx.id} className="group transition-colors">
                <TableCell className="py-3">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-medium text-sm line-clamp-1">{tx.product?.name}</span>
                    <span className="text-[10px] text-muted-foreground font-mono uppercase">
                      {tx.product?.sku}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <Badge 
                    variant={tx.action_type === 'take' ? 'destructive' : 'secondary'}
                    className="capitalize text-[10px] h-5"
                  >
                    {tx.action_type}
                  </Badge>
                </TableCell>
                <TableCell className="font-mono text-sm">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger className="flex items-center gap-1.5">
                        <span className={tx.action_type === 'take' ? 'text-red-600' : 'text-green-600'}>
                          {tx.action_type === 'take' ? '-' : '+'}{tx.quantity}
                        </span>
                        <span className="text-[10px] text-muted-foreground">{tx.product?.unit}</span>
                      </TooltipTrigger>
                      <TooltipContent side="top">
                        <p className="text-xs font-medium">Purpose: {tx.purpose}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  <div className="flex items-center gap-2">
                    <Avatar className="h-6 w-6">
                      <AvatarFallback className="text-[10px] uppercase bg-secondary">
                        {tx.user?.name?.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs">{tx.user?.name}</span>
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <p className="text-xs text-muted-foreground whitespace-nowrap">
                    {formatDistanceToNow(new Date(tx.created_at), { addSuffix: true })}
                  </p>
                </TableCell>
              </TableRow>
            ))}
            {transactions?.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-12 border-none">
                  <div className="flex flex-col items-center justify-center text-muted-foreground">
                    <div className="rounded-full bg-muted p-3 mb-3">
                      <ArrowLeftRight className="h-6 w-6 opacity-40" />
                    </div>
                    <p className="font-medium text-sm">No activity recorded yet</p>
                    <p className="text-xs">Inventory movements will appear here.</p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <div className="mt-4 sm:hidden">
            <Button variant="outline" size="sm" className="w-full" asChild>
                <Link href="/transactions">View All History</Link>
            </Button>
        </div>
      </CardContent>
    </Card>
  )
}
