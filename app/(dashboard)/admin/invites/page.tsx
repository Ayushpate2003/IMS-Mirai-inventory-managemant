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
import { format } from 'date-fns'
import { MailPlus, Clock, CheckCircle2 } from 'lucide-react'
import { InviteUserForm } from './invite-form'

export default async function InvitesPage() {
  await requireAdmin()
  const supabase = await createClient()
  
  const { data: invites } = await supabase
    .from('invites')
    .select(`
      *,
      sender:profiles!sent_by_id(name)
    `)
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Invitations</h1>
          <p className="text-muted-foreground">Invite new members to join the system.</p>
        </div>
        <InviteUserForm />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Invites</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {invites?.filter(i => !i.used_at && new Date(i.expires_at) > new Date()).length || 0}
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Accepted</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {invites?.filter(i => i.used_at).length || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Sent Invitations</CardTitle>
          <CardDescription>A record of all invites sent to potential members.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Sent By</TableHead>
                <TableHead>Sent Date</TableHead>
                <TableHead className="text-right">Expires At</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invites?.map((invite) => {
                const isExpired = !invite.used_at && new Date(invite.expires_at) < new Date()
                const isUsed = !!invite.used_at

                return (
                  <TableRow key={invite.id}>
                    <TableCell className="font-medium">{invite.email}</TableCell>
                    <TableCell>
                      {isUsed ? (
                        <Badge variant="secondary" className="bg-green-100 text-green-800 hover:bg-green-100">Accepted</Badge>
                      ) : isExpired ? (
                        <Badge variant="destructive" className="opacity-70">Expired</Badge>
                      ) : (
                        <Badge variant="outline" className="animate-pulse">Pending</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">{invite.sender?.name}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {format(new Date(invite.created_at), 'MMM d, yyyy')}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground text-sm">
                      {format(new Date(invite.expires_at), 'MMM d, HH:mm')}
                    </TableCell>
                  </TableRow>
                )
              })}
              {invites?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                    No invitations sent yet.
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
