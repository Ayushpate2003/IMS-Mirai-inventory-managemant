'use client'

import { useState } from 'react'
import { ArrowUpDown, CalendarIcon, Loader2 } from 'lucide-react'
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
import { cn } from '@/lib/utils'

const takeSchema = z.object({
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
  purpose: z.string().min(10, 'Please provide a detailed purpose (min 10 characters)'),
  date: z.date(),
})

interface TakeItemButtonProps {
  product: {
    id: string
    name: string
    quantity: number
    unit: string
  }
}

export function TakeItemButton({ product }: TakeItemButtonProps) {
  const [open, setOpen] = useState(false)
  const [isPending, setIsPending] = useState(false)

  const form = useForm<z.infer<typeof takeSchema>>({
    resolver: zodResolver(takeSchema),
    defaultValues: {
      quantity: 1,
      purpose: '',
      date: new Date(),
    },
  })

  async function onSubmit(values: z.infer<typeof takeSchema>) {
    if (values.quantity > product.quantity) {
      toast.error(`Insufficient stock! Only ${product.quantity} ${product.unit} available.`)
      return
    }

    setIsPending(true)
    try {
      await recordTransaction({
        product_id: product.id,
        quantity: values.quantity,
        purpose: values.purpose,
        action_type: 'take',
        createdAt: values.date,
      })
      toast.success(`Successfully recorded taking ${values.quantity} ${product.unit} of ${product.name}`)
      form.reset()
      setOpen(false)
    } catch (err: any) {
      toast.error(err.message || 'Failed to record transaction')
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="group border-primary/20 hover:border-primary/50 hover:bg-primary/5">
          <ArrowUpDown className="mr-2 h-4 w-4 text-primary transition-transform group-hover:scale-110" />
          Take Item
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <DialogHeader>
              <DialogTitle>Take {product.name}</DialogTitle>
              <DialogDescription>
                Record taking an item from the inventory. Current stock: <span className="font-bold text-foreground">{product.quantity} {product.unit}</span>
              </DialogDescription>
            </DialogHeader>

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
                    <FormLabel>Purpose / Project</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="e.g. Taking for PCB Prototype Project #42" 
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
                    Recording...
                  </>
                ) : (
                  'Confirm Take'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
