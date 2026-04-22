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
import { Inbox, CheckCircle, XCircle, Clock } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { RequestActions } from './request-actions'

export default async function RequestsPage() {
  await requireAdmin()
  const supabase = await createClient()
  
  const { data: requests } = await supabase
    .from('inventory_requests')
    .select(`
      *,
      product:products(name, sku, quantity, unit),
      user:profiles!inventory_requests_user_id_fkey(name, email)
    `)
    .order('created_at', { ascending: false })

  const pendingRequests = requests?.filter(r => r.status === 'pending') || []
  const resolvedRequests = requests?.filter(r => r.status !== 'pending') || []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Approval Inbox</h1>
        <p className="text-muted-foreground">Manage pending inventory usage requests from members.</p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {/* Pending Requests */}
        <Card className="border-primary/20 shadow-sm overflow-hidden">
          <CardHeader className="bg-primary/5">
            <CardTitle className="flex items-center gap-2 text-primary">
              <Clock className="h-5 w-5" />
              Pending Requests ({pendingRequests.length})
            </CardTitle>
            <CardDescription>
              These requests require your review before stock can be deducted.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Purpose</TableHead>
                  <TableHead>Requested</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingRequests.map((req) => (
                  <TableRow key={req.id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{req.user?.name}</span>
                        <span className="text-xs text-muted-foreground">{req.user?.email}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-semibold">{req.product?.name}</span>
                        <span className="text-xs text-muted-foreground font-mono">{req.product?.sku}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-bold">{req.quantity}</span> {req.product?.unit}
                    </TableCell>
                    <TableCell className="max-w-[200px]">
                      <p className="text-xs italic line-clamp-2" title={req.purpose}>"{req.purpose}"</p>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(req.created_at), { addSuffix: true })}
                    </TableCell>
                    <TableCell className="text-right">
                      <RequestActions requestId={req.id} />
                    </TableCell>
                  </TableRow>
                ))}
                {pendingRequests.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center">
                      <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <CheckCircle className="h-8 w-8 text-green-500 opacity-50" />
                        <p>No pending requests. You're all caught up!</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Resolved Requests */}
        {resolvedRequests.length > 0 && (
          <Card className="opacity-80">
            <CardHeader>
              <CardTitle className="text-base font-semibold">Resolved Requests</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableBody>
                  {resolvedRequests.slice(0, 10).map((req) => (
                    <TableRow key={req.id} className="text-xs">
                      <TableCell className="w-[100px]">
                         <Badge variant={req.status === 'approved' ? 'default' : 'destructive'} className="uppercase text-[9px]">
                           {req.status}
                         </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium">{req.user?.name}</span> took {req.quantity} {req.product?.unit} of {req.product?.name}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-right">
                        {formatDistanceToNow(new Date(req.created_at), { addSuffix: true })}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
