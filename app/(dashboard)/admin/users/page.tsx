import { requireAdmin } from '@/lib/auth/session'
import { supabaseAdmin } from '@/lib/supabase/admin'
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { format } from 'date-fns'
import { ShieldCheck, User } from 'lucide-react'
import { InviteUserDialog } from './invite-user-dialog'

export default async function UsersPage() {
  await requireAdmin()

  const { data: lifecycleUsers } = await supabaseAdmin
    .from('users')
    .select('email, role, status, last_login_at, created_at')
    .order('created_at', { ascending: false })

  const { data: profiles } = await supabaseAdmin
    .from('profiles')
    .select('id, email, name')

  const profileByEmail = new Map(
    (profiles || []).map((item) => [item.email.trim().toLowerCase(), item])
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Team Members</h1>
          <p className="text-muted-foreground">Manage and view all registered users in the organization.</p>
        </div>
        <InviteUserDialog />
      </div>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Member Directory</CardTitle>
          <CardDescription>All users who have accepted an invite and set up their profile.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last Login</TableHead>
                <TableHead className="text-right">Joined Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lifecycleUsers?.map((member) => {
                const profile = profileByEmail.get(member.email.trim().toLowerCase())
                const lifecycleStatus = member.status ?? 'active'
                return (
                <TableRow key={member.email}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="capitalize">
                          {(profile?.name || member.email).charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-medium">{profile?.name || member.email.split('@')[0]}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{member.email}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      {member.role === 'admin' ? (
                        <>
                          <ShieldCheck className="h-4 w-4 text-primary" />
                          <span className="font-semibold text-primary">Admin</span>
                        </>
                      ) : (
                        <>
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span>Member</span>
                        </>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={lifecycleStatus === 'active' ? 'secondary' : 'outline'}
                      className={lifecycleStatus === 'active' ? 'bg-green-100 text-green-800' : ''}
                    >
                      {lifecycleStatus === 'active' ? 'Active' : 'Invited'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {member.last_login_at
                      ? format(new Date(member.last_login_at), 'MMM d, yyyy h:mm a')
                      : 'Never'}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground text-sm">
                    {format(new Date(member.created_at), 'MMM d, yyyy')}
                  </TableCell>
                </TableRow>
              )})}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
