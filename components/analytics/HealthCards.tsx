import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CheckCircle2, AlertTriangle, XCircle, TrendingUp } from 'lucide-react'

interface HealthStats {
  healthy: number
  lowStock: number
  outOfStock: number
  overStock: number
  totalItems: number
}

export function InventoryHealthCards({ stats }: { stats: HealthStats }) {
  const cards = [
    {
      title: 'Healthy Levels',
      value: stats.healthy,
      icon: CheckCircle2,
      color: 'text-green-600',
      bg: 'bg-green-50',
      description: 'Items within optimal range',
    },
    {
      title: 'Low Stock',
      value: stats.lowStock,
      icon: AlertTriangle,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      description: 'Nearing minimum threshold',
    },
    {
      title: 'Out of Stock',
      value: stats.outOfStock,
      icon: XCircle,
      color: 'text-red-600',
      bg: 'bg-red-50',
      description: 'Immediate restock required',
    },
    {
      title: 'Overstock',
      value: stats.overStock,
      icon: TrendingUp,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      description: 'Exceeding storage capacity',
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => (
        <Card key={card.title} className="shadow-sm border-none bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">{card.title}</CardTitle>
            <div className={`${card.bg} p-2 rounded-full`}>
              <card.icon className={`h-4 w-4 ${card.color}`} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{card.value}</div>
            <p className="text-xs text-muted-foreground mt-1">{card.description}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
