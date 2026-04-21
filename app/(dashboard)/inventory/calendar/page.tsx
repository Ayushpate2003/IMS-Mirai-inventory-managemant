'use client'

import { useState, useMemo, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Calendar } from '@/components/ui/calendar'
import { Badge } from '@/components/ui/badge'
import { 
    format, 
    startOfMonth, 
    endOfMonth, 
    isSameDay, 
    parseISO 
} from 'date-fns'
import { 
    ArrowLeftRight, 
    Calendar as CalendarIcon, 
    History,
    Plus,
    Minus,
    RotateCcw,
    Replace
} from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'

export default function InventoryCalendarPage() {
  const [date, setDate] = useState<Date | undefined>(new Date())
  const [month, setMonth] = useState<Date>(new Date())
  const [transactions, setTransactions] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const supabase = createClient()

  // Fetch transactions for the current visible month
  useEffect(() => {
    async function fetchTransactions() {
      setIsLoading(true)
      try {
        const start = startOfMonth(month).toISOString()
        const end = endOfMonth(month).toISOString()

        const { data, error } = await supabase
          .from('transactions')
          .select(`
            *,
            product:products(name, sku, unit),
            user:profiles(name)
          `)
          .gte('created_at', start)
          .lte('created_at', end)
          .order('created_at', { ascending: false })

        if (error) throw error
        setTransactions(data || [])
      } catch (err) {
        console.error('Failed to fetch calendar data:', err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchTransactions()
  }, [month])

  // Group transactions by date for activity indicators
  const statsByDate = useMemo(() => {
    const stats: Record<string, number> = {}
    transactions.forEach(tx => {
      const d = format(parseISO(tx.created_at), 'yyyy-MM-dd')
      stats[d] = (stats[d] || 0) + 1
    })
    return stats
  }, [transactions])

  const selectedTransactions = useMemo(() => {
    if (!date) return []
    return transactions.filter(tx => isSameDay(parseISO(tx.created_at), date))
  }, [transactions, date])

  const getActionIcon = (type: string) => {
    switch (type) {
      case 'admin_add': return <Plus className="h-3 w-3 text-green-600" />
      case 'take': return <Minus className="h-3 w-3 text-red-600" />
      case 'return': return <RotateCcw className="h-3 w-3 text-blue-600" />
      case 'replace': return <Replace className="h-3 w-3 text-amber-600" />
      case 'admin_remove': return <Minus className="h-3 w-3 text-red-600" />
      default: return <ArrowLeftRight className="h-3 w-3" />
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">Inventory Calendar</h1>
        <p className="text-muted-foreground"> Browse stock movements and activities by date.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <Card className="md:col-span-4 lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-sm font-medium">Activity Explorer</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Calendar
              mode="single"
              selected={date}
              onSelect={setDate}
              onMonthChange={setMonth}
              className="rounded-md border-t"
              modifiers={{
                hasActivity: (date) => !!statsByDate[format(date, 'yyyy-MM-dd')]
              }}
              modifiersClassNames={{
                hasActivity: "font-bold text-primary underline decoration-2 decoration-primary/30"
              }}
            />
          </CardContent>
        </Card>

        <div className="md:col-span-8 lg:col-span-9 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="space-y-1">
                <CardTitle className="text-xl">
                  {date ? format(date, 'MMMM do, yyyy') : 'Select a date'}
                </CardTitle>
                <CardDescription>
                  {selectedTransactions.length} transaction{selectedTransactions.length !== 1 ? 's' : ''} recorded.
                </CardDescription>
              </div>
              <History className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {isLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-4">
                      <Skeleton className="h-12 w-12 rounded-full" />
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-[200px]" />
                        <Skeleton className="h-4 w-[150px]" />
                      </div>
                    </div>
                  ))
                ) : selectedTransactions.length > 0 ? (
                  <div className="divide-y">
                    {selectedTransactions.map((tx) => (
                      <div key={tx.id} className="py-4 first:pt-0 last:pb-0">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-3">
                            <div className="mt-1 rounded-full bg-secondary p-1.5">
                              {getActionIcon(tx.action_type)}
                            </div>
                            <div>
                              <p className="font-semibold">{tx.product?.name}</p>
                              <p className="text-xs text-muted-foreground font-mono">{tx.product?.sku}</p>
                              <div className="mt-2 flex items-center gap-2">
                                <Badge variant="outline" className="text-[10px] h-5 capitalize">
                                  {tx.action_type.replace('_', ' ')}
                                </Badge>
                                <span className="text-sm font-bold">
                                  {tx.action_type === 'take' || tx.action_type === 'admin_remove' || tx.action_type === 'replace' ? '-' : '+'}{tx.quantity} {tx.product?.unit}
                                </span>
                              </div>
                              <p className="mt-2 text-sm text-muted-foreground italic border-l-2 pl-3 border-muted">
                                "{tx.purpose}"
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-xs font-medium">{tx.user?.name}</p>
                            <p className="text-[10px] text-muted-foreground">
                                {format(parseISO(tx.created_at), 'p')}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                    <CalendarIcon className="h-12 w-12 mb-4 opacity-20" />
                    <p className="text-sm">No activity recorded for this date.</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
