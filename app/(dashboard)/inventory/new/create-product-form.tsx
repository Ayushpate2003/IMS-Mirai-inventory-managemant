'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import Image from 'next/image'
import { Loader2, Sparkles, RefreshCw, AlertTriangle } from 'lucide-react'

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { createProduct } from '../actions'

  const productSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  sku: z.string().min(1, 'SKU is required'),
  description: z.string().optional(),
  quantity: z.number().min(0, 'Quantity cannot be negative'),
  unit: z.string().min(1, 'Unit is required'),
  min_threshold: z.number().min(0),
  max_threshold: z.number().min(1),
  category_id: z.string().uuid('Category is required'),
  image_url: z.string().optional().nullable(),
  ai_generated: z.boolean().default(false),
})

interface CreateProductFormProps {
  categories: { id: string; name: string }[]
}

export function CreateProductForm({ categories }: CreateProductFormProps) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [aiConfidence, setAiConfidence] = useState<number | null>(null)
  const [aiSuggestedFields, setAiSuggestedFields] = useState<Set<string>>(new Set())

  const form = useForm<z.infer<typeof productSchema>>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: '',
      sku: '',
      description: '',
      quantity: 0,
      unit: 'pcs',
      min_threshold: 10,
      max_threshold: 1000,
      category_id: '',
      image_url: null,
      ai_generated: false,
    },
  })

  async function onSubmit(values: z.infer<typeof productSchema>) {
    setIsPending(true)
    try {
      await createProduct(values)
      toast.success('Product added successfully')
      router.push('/inventory')
      router.refresh()
    } catch (err: any) {
      toast.error(err.message || 'Failed to save product')
      setIsPending(false)
    }
  }

  const applyAiResult = (data: {
    name?: string
    description?: string
    category?: string
    confidence?: number
    imageUrl?: string
  }) => {
    const suggested = new Set<string>()

    if (data.name) {
      form.setValue('name', data.name)
      suggested.add('name')
    }

    if (data.description) {
      form.setValue('description', data.description)
      suggested.add('description')
    }

    if (typeof data.confidence === 'number') {
      setAiConfidence(data.confidence)
    }

    if (data.imageUrl) {
      form.setValue('image_url', data.imageUrl)
      suggested.add('image_url')
    }

    form.setValue('ai_generated', true)

    if (data.category) {
      const categoryText = data.category.toLowerCase()
      const matchedCategory = categories.find((category) =>
        category.name.toLowerCase().includes(categoryText)
      )
      if (matchedCategory) {
        form.setValue('category_id', matchedCategory.id)
        suggested.add('category_id')
      }
    }

    setAiSuggestedFields(suggested)
  }

  const analyzeImage = async () => {
    if (!selectedFile) {
      toast.error('Please upload an image first.')
      return
    }

    setIsAnalyzing(true)
    try {
      const formData = new FormData()
      formData.append('image', selectedFile)

      const response = await fetch('/api/ai/extract-item', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Failed to analyze image')
      }

      applyAiResult(data)
      toast.success('AI suggestions applied. Review before saving.')
    } catch (error: any) {
      toast.error(error?.message || 'Image analysis failed')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const onFilePick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Only JPG, PNG, and WEBP files are allowed.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be 5MB or smaller.')
      return
    }

    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
    setAiConfidence(null)
    setAiSuggestedFields(new Set())
    form.setValue('ai_generated', false)
  }

  const isAiSuggested = (field: string) => aiSuggestedFields.has(field)

  return (
    <Card>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className="space-y-6 pt-6">
            <div className="flex flex-col gap-6">
              <div className="rounded-lg border p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold">Step 1: Upload Item Image</h3>
                    <p className="text-xs text-muted-foreground">
                      JPG, PNG, WEBP up to 5MB
                    </p>
                  </div>
                  {aiConfidence !== null ? (
                    <Badge variant={aiConfidence < 0.6 ? 'destructive' : 'secondary'}>
                      AI Confidence: {Math.round(aiConfidence * 100)}%
                    </Badge>
                  ) : null}
                </div>

                <div className="grid gap-4 md:grid-cols-[220px,1fr]">
                  <div className="relative h-36 overflow-hidden rounded-md border bg-muted/20">
                    {previewUrl ? (
                      <Image
                        src={previewUrl}
                        alt="Selected item"
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                        No image selected
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <Input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      capture="environment"
                      onChange={onFilePick}
                      disabled={isAnalyzing}
                    />
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        onClick={analyzeImage}
                        disabled={!selectedFile || isAnalyzing}
                      >
                        {isAnalyzing ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Analyzing image...
                          </>
                        ) : (
                          <>
                            <Sparkles className="mr-2 h-4 w-4" />
                            Analyze with AI
                          </>
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={analyzeImage}
                        disabled={!selectedFile || isAnalyzing}
                      >
                        <RefreshCw className="mr-2 h-4 w-4" />
                        Retry AI
                      </Button>
                    </div>
                    {aiConfidence !== null && aiConfidence < 0.6 ? (
                      <div className="flex items-center gap-2 rounded-md border border-amber-400/50 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        AI might be incorrect. Please verify all fields manually.
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem className="col-span-1 md:col-span-2">
                      <FormLabel className="flex items-center gap-2">
                        Product Name
                        {isAiSuggested('name') ? (
                          <Badge variant="outline" className="text-[10px]">
                            AI Suggested
                          </Badge>
                        ) : null}
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. 10k Resistor" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="sku"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>SKU / Part Number</FormLabel>
                      <FormControl>
                        <Input placeholder="RES-10K" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="category_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        Category
                        {isAiSuggested('category_id') ? (
                          <Badge variant="outline" className="text-[10px]">
                            AI Suggested
                          </Badge>
                        ) : null}
                      </FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                           <SelectTrigger>
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {categories.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    Description
                    {isAiSuggested('description') ? (
                      <Badge variant="outline" className="text-[10px]">
                        AI Suggested
                      </Badge>
                    ) : null}
                  </FormLabel>
                    <FormControl>
                      <Textarea placeholder="Details about the product..." className="min-h-[100px]" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="image_url"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        Stored Image URL
                        {isAiSuggested('image_url') ? (
                          <Badge variant="outline" className="text-[10px]">
                            AI Suggested
                          </Badge>
                        ) : null}
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Auto-filled after AI extraction"
                          {...field}
                          value={field.value ?? ''}
                          onChange={(e) => field.onChange(e.target.value || null)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Initial Stock Quantity</FormLabel>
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
                  name="unit"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Unit of Measurement</FormLabel>
                      <FormControl>
                        <Input placeholder="pcs, kg, meters..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-muted/30 p-6 rounded-lg border">
                <div className="col-span-1 md:col-span-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-2">Threshold Alerts</div>
                <FormField
                  control={form.control}
                  name="min_threshold"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Minimum Threshold</FormLabel>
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
                  name="max_threshold"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Maximum Threshold</FormLabel>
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
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex justify-end space-x-4 border-t px-6 py-4">
            <Button type="button" variant="outline" onClick={() => router.push('/inventory')} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Saving...' : 'Create Product'}
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  )
}
