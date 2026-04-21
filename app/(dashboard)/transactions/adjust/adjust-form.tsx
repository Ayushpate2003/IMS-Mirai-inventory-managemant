'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Loader2 } from 'lucide-react'

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { recordTransaction } from '@/lib/actions/transactions'

const adjustmentSchema = z.object({
  product_id: z.string().min(1, 'Select a product'),
  action_type: z.enum(['admin_add', 'admin_remove', 'return', 'replace']),
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
  purpose: z.string().min(10, 'Please provide a reason (min 10 characters)'),
  note: z.string().max(250, 'Note is too long').optional(),
})

type AdjustmentValues = z.infer<typeof adjustmentSchema>

interface AdjustmentFormProps {
  products: {
    id: string
    name: string
    sku: string
    quantity: number
    unit: string
  }[]
}

export function AdjustmentForm({ products }: AdjustmentFormProps) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)

  const form = useForm<AdjustmentValues>({
    resolver: zodResolver(adjustmentSchema),
    defaultValues: {
      product_id: '',
      action_type: 'admin_add',
      quantity: 1,
      purpose: '',
      note: '',
    },
  })

  const selectedProductId = form.watch('product_id')
  const selectedProduct = useMemo(
    () => products.find((product) => product.id === selectedProductId),
    [products, selectedProductId]
  )

  async function onSubmit(values: AdjustmentValues) {
    const deductionActions = ['admin_remove', 'replace']
    if (
      selectedProduct &&
      deductionActions.includes(values.action_type) &&
      values.quantity > selectedProduct.quantity
    ) {
      toast.error(
        `Insufficient stock. ${selectedProduct.name} has only ${selectedProduct.quantity} ${selectedProduct.unit}.`
      )
      return
    }

    setIsPending(true)
    try {
      await recordTransaction({
        product_id: values.product_id,
        quantity: values.quantity,
        purpose: values.purpose,
        action_type: values.action_type,
        note: values.note,
      })

      toast.success('Manual adjustment recorded successfully')
      form.reset({
        ...values,
        quantity: 1,
        purpose: '',
        note: '',
      })
      router.refresh()
    } catch (error: any) {
      toast.error(error?.message || 'Failed to record adjustment')
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField
            control={form.control}
            name="product_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Product</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="h-10 w-full">
                      <SelectValue placeholder="Select product" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {products.map((product) => (
                      <SelectItem key={product.id} value={product.id}>
                        {product.name} ({product.sku}) - {product.quantity} {product.unit}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="action_type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Action Type</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="h-10 w-full">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="admin_add">Admin Add</SelectItem>
                    <SelectItem value="admin_remove">Admin Remove</SelectItem>
                    <SelectItem value="return">Return</SelectItem>
                    <SelectItem value="replace">Replace</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="quantity"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Quantity</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={1}
                  value={field.value}
                  onChange={(event) => field.onChange(Number(event.target.value))}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="purpose"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Purpose</FormLabel>
              <FormControl>
                <Textarea
                  className="min-h-24"
                  placeholder="Explain why this stock adjustment is required."
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="note"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Admin Note (optional)</FormLabel>
              <FormControl>
                <Input placeholder="Optional note for audit trail" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {selectedProduct ? (
          <div className="rounded-md border bg-muted/20 p-3 text-sm text-muted-foreground">
            Current stock for <span className="font-semibold">{selectedProduct.name}</span>: {selectedProduct.quantity} {selectedProduct.unit}
          </div>
        ) : null}

        <div className="flex justify-end">
          <Button type="submit" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              'Save Adjustment'
            )}
          </Button>
        </div>
      </form>
    </Form>
  )
}
