import * as z from 'zod'

export const inviteSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  role: z.enum(['user']).default('user'),
})

export type InviteRequest = z.infer<typeof inviteSchema>
