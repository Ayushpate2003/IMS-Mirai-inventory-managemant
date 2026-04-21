'use client'

import { useState } from 'react'
import { Plus, RotateCcw, Replace, CalendarIcon, Loader2, ArrowUpDown, MinusCircle, ShoppingCart } from 'lucide-react'
import { toast } from 'sonner'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { format } from 'date-fns'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { recordTransaction } from '@/lib/actions/transactions'
import { createInventoryRequest } from '@/lib/actions/requests'
import { cn } from '@/lib/utils'

const actionSchema = z.object({
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
  purpose: z.string().min(10, 'Please provide a reason (min 10 characters)'),
  date: z.date(),
  action_type: z.enum(['take', 'admin_add', 'return', 'replace']),
})

interface ProductActionDialogProps {
  product: {
    id: string
    name: string
    quantity: number
    unit: string
    governanceType?: 'none' | 'admin_approval'
  }
  isAdmin: boolean
}

export function ProductActionDialog({ product, isAdmin }: ProductActionDialogProps) {
  const [open, setOpen] = useState(false)
  const [isPending, setIsPending] = useState(false)
  const [activeTab, setActiveTab] = useState<'take' | 'admin_add' | 'return' | 'replace'>('take')

  const needsApproval = !isAdmin && product.governanceType === 'admin_approval' && activeTab === 'take'

  const form = useForm<z.infer<typeof actionSchema>>({
    resolver: zodResolver(actionSchema),
    defaultValues: {
      quantity: 1,
      purpose: '',
      date: new Date(),
      action_type: 'take',
    },
  })

  async function onSubmit(values: z.infer<typeof actionSchema>) {
    setIsPending(true)
    try {
      if (needsApproval) {
        await createInventoryRequest({
          product_id: product.id,
          quantity: values.quantity,
          purpose: values.purpose,
        })
        toast.success(`Request for ${values.quantity} ${product.unit} submitted for approval`)
      } else {
        await recordTransaction({
          product_id: product.id,
          quantity: values.quantity,
          purpose: values.purpose,
          action_type: values.action_type,
          createdAt: values.date,
        })
        
        const actionLabels = {
          take: 'recorded usage of',
          admin_add: 'restocked',
          return: 'returned',
          replace: 'replaced',
        }
        
        toast.success(`Successfully ${actionLabels[values.action_type]} ${values.quantity} ${product.unit} of ${product.name}`)
      }
      
      form.reset({
        ...form.getValues(),
        quantity: 1,
        purpose: '',
      })
      setOpen(false)
    } catch (err: any) {
      toast.error(err.message || 'Failed to process action')
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-9 px-3 gap-2">
          <ArrowUpDown className="h-4 w-4" />
          Quick Action
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <DialogHeader>
              <DialogTitle>Stock Actions: {product.name}</DialogTitle>
              <DialogDescription>
                Select an action type and enter details to update stock levels.
              </DialogDescription>
            </DialogHeader>

            <Tabs 
              value={activeTab} 
              onValueChange={(v) => {
                const type = v as any
                setActiveTab(type)
                form.setValue('action_type', type)
              }} 
              className="w-full"
            >
              <TabsList className={cn("grid w-full", isAdmin ? "grid-cols-4" : "grid-cols-1")}>
                <TabsTrigger value="take" className="text-xs">
                  <ShoppingCart className="mr-2 h-3 w-3" /> Take
                </TabsTrigger>
                {isAdmin && (
                  <>
                    <TabsTrigger value="admin_add" className="text-xs">
                      <Plus className="mr-2 h-3 w-3" /> Add
                    </TabsTrigger>
                    <TabsTrigger value="return" className="text-xs">
                      <RotateCcw className="mr-2 h-3 w-3" /> Return
                    </TabsTrigger>
                    <TabsTrigger value="replace" className="text-xs">
                      <Replace className="mr-2 h-3 w-3" /> Replace
                    </TabsTrigger>
                  </>
                )}
              </TabsList>
            </Tabs>

            <div className="grid gap-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Quantity</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          {...field} 
                          onChange={(e) => field.onChange(Number(e.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel className="mb-2">Date</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value ? (
                                format(field.value, "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) =>
                              date > new Date() || date < new Date("1900-01-01")
                            }
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="purpose"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {activeTab === 'take' ? 'Purpose of Removal' :
                       activeTab === 'admin_add' ? 'Restock Reason' : 
                       activeTab === 'return' ? 'Return Reason' : 'Replacement Reason'}
                    </FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Provide details for this stock adjustment." 
                        className="min-h-[100px]"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  needsApproval ? 'Submit for Approval' : 'Confirm Action'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
