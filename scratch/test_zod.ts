import * as z from 'zod'

const productSchema = z.object({
  quantity: z.coerce.number(),
})

type P = z.infer<typeof productSchema>
const p: P = { quantity: 1 }
console.log(typeof p.quantity)
