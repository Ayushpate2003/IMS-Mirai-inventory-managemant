'use client'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'

interface CategoryStock {
  name: string
  quantity: number
  minThreshold: number
}

interface StockChartProps {
  data: CategoryStock[]
}

const getBarColor = (qty: number, min: number) => {
  if (qty === 0) return '#ef4444' // red-500
  if (qty < min) return '#f59e0b' // amber-500
  return '#22c55e' // green-500
}

export function StockChart({ data }: StockChartProps) {
  return (
    <Card className="shadow-sm">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Stock Overview by Category</CardTitle>
        <CardDescription>
          Total items currently in stock across all departments.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{
                top: 5,
                right: 10,
                left: 10,
                bottom: 20,
              }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#888888', fontSize: 12 }}
                interval={0}
                angle={-20}
                textAnchor="end"
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#888888', fontSize: 12 }}
              />
              <Tooltip
                cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload as CategoryStock
                    return (
                      <div className="rounded-lg border bg-background p-2 shadow-sm text-xs">
                        <div className="font-medium mb-1">{data.name}</div>
                        <div className="flex justify-between gap-4">
                          <span className="text-muted-foreground">Quantity:</span>
                          <span className="font-bold">{data.quantity}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-muted-foreground">Min Threshold:</span>
                          <span>{data.minThreshold}</span>
                        </div>
                        {data.quantity < data.minThreshold && (
                          <div className="mt-1 text-amber-600 font-medium">
                            Below Threshold
                          </div>
                        )}
                      </div>
                    )
                  }
                  return null
                }}
              />
              <Bar dataKey="quantity" radius={[4, 4, 0, 0]} barSize={40}>
                {data.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={getBarColor(entry.quantity, entry.minThreshold)}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
