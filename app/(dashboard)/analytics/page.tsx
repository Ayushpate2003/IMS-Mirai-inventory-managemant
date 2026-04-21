import { getConsumptionStats, getInventoryHealth } from '@/lib/actions/analytics'
import { ConsumptionChart } from '@/components/analytics/ConsumptionChart'
import { CategoryUsageChart } from '@/components/analytics/CategoryUsageChart'
import { InventoryHealthCards } from '@/components/analytics/HealthCards'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { FileDown, Calendar } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default async function AnalyticsPage() {
  const stats = await getConsumptionStats(30)
  const health = await getInventoryHealth()

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Intelligence & Analytics</h1>
          <p className="text-muted-foreground">Strategic insights into inventory movement and organizational health.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="gap-2">
            <Calendar className="h-4 w-4" /> Last 30 Days
          </Button>
          <Button className="gap-2">
            <FileDown className="h-4 w-4" /> Download Report
          </Button>
        </div>
      </div>

      <InventoryHealthCards stats={health} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
           <ConsumptionChart data={stats.dailyData} />
        </div>
        <div className="lg:col-span-1">
           <CategoryUsageChart data={stats.categoryStats} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Top Consumed Products</CardTitle>
            <CardDescription>Items with highest turnover in the selected period.</CardDescription>
          </CardHeader>
          <CardContent>
             {/* Placeholder for future detailed list component */}
             <div className="text-sm text-center py-10 text-muted-foreground">
               Detailed product turnover data scheduled for Phase 3 optimization.
             </div>
          </CardContent>
        </Card>
        
        <Card className="shadow-sm border-primary/10 bg-primary/5">
          <CardHeader>
            <CardTitle className="text-primary font-bold">Predictive Forecasting</CardTitle>
            <CardDescription>Estimated days of stock remaining based on daily consumption.</CardDescription>
          </CardHeader>
          <CardContent>
             <div className="space-y-4">
               <div className="p-4 rounded-lg bg-white shadow-sm border border-primary/10">
                 <p className="text-xs font-semibold text-primary uppercase">Critical Stockout Predicted</p>
                 <p className="text-sm mt-1"><strong>3 Products</strong> are estimated to run out within the next 48 hours based on current usage trends.</p>
               </div>
               <div className="text-center py-4">
                 <Button variant="link" className="text-primary text-xs">View Full Forecast Report</Button>
               </div>
             </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
