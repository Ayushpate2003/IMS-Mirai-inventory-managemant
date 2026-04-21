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
import { FileDown, ShieldCheck, User, Info } from 'lucide-react'
import { format } from 'date-fns'
import { Button } from '@/components/ui/button'

export default async function AuditPage() {
  await requireAdmin()
  const supabase = await createClient()
  
  const { data: logs } = await supabase
    .from('audit_logs')
    .select(`
      *,
      actor:profiles(name, email)
    `)
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">System Audit Log</h1>
          <p className="text-muted-foreground">Traceability and compliance record for all administrative actions.</p>
        </div>
        <Button variant="outline" className="gap-2">
          <FileDown className="h-4 w-4" /> Export CSV
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Security Events
          </CardTitle>
          <CardDescription>
            Logs include product changes, user role updates, and system configuration adjustments.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Event Time</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs?.map((log) => (
                <TableRow key={log.id} className="group">
                  <TableCell className="text-xs font-mono text-muted-foreground whitespace-nowrap">
                    {format(new Date(log.created_at), 'yyyy-MM-dd HH:mm:ss')}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center">
                        <User className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">{log.actor?.name || 'System'}</span>
                        <span className="text-[10px] text-muted-foreground">{log.actor?.email}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="font-mono text-[10px] uppercase tracking-wider">
                      {log.action.replace('_', ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-xs font-medium uppercase text-muted-foreground">{log.entity_type}</span>
                      <span className="text-[10px] font-mono opacity-50 truncate w-24" title={log.entity_id}>
                        {log.entity_id}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                       <Info className="h-3 w-3" />
                       <span className="truncate max-w-[300px]">
                         {JSON.stringify(log.metadata || {})}
                       </span>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {logs?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                    No audit records found.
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
