import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CheckCircle2, AlertCircle, Database, Lock, Mail, Server } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'

interface StatusItemProps {
  label: string
  status: 'healthy' | 'warning' | 'error'
  icon: any
}

function StatusItem({ label, status, icon: Icon }: StatusItemProps) {
  const statusConfig = {
    healthy: {
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-100',
      label: 'Healthy'
    },
    warning: {
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-100',
      label: 'Attention'
    },
    error: {
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      borderColor: 'border-red-100',
      label: 'Service Down'
    }
  }

  const config = statusConfig[status]

  return (
    <div className={cn(
      "flex items-center justify-between p-2.5 rounded-lg border",
      config.bgColor,
      config.borderColor
    )}>
      <div className="flex items-center gap-2.5">
        <Icon className={cn("h-4 w-4", config.color)} />
        <span className="text-sm font-medium">{label}</span>
      </div>
      <Badge variant="outline" className={cn(
        "h-5 text-[10px] border-none shadow-none uppercase font-bold",
        config.color
      )}>
        {config.label}
      </Badge>
    </div>
  )
}

export function SystemStatus({ lowStockCount }: { lowStockCount: number }) {
  return (
    <Card className="shadow-sm">
      <CardHeader>
        <CardTitle className="text-base font-semibold">System Monitoring</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        <StatusItem label="Database" status="healthy" icon={Database} />
        <StatusItem label="Auth Service" status="healthy" icon={Lock} />
        <StatusItem label="API Gateway" status="healthy" icon={Server} />
        <StatusItem label="Email (Resend)" status="healthy" icon={Mail} />
        <StatusItem 
          label="Stock Thresholds" 
          status={lowStockCount > 0 ? 'warning' : 'healthy'} 
          icon={CheckCircle2} 
        />
      </CardContent>
    </Card>
  )
}
