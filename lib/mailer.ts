import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

/**
 * Sends an invite email through Supabase Edge Function.
 */
export async function sendInviteEmail(email: string, token: string) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

  if (!supabaseUrl) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL is not configured')
  }
  if (!serviceRoleKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured')
  }

  const endpoint = `${supabaseUrl}/functions/v1/send-invite-email`
  const inviteLink = `${appUrl}/invite/accept?token=${token}`

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${serviceRoleKey}`,
      apikey: serviceRoleKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      inviteLink,
      appName: 'IMS Mirai',
    }),
  })

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`Failed to send invite email via Supabase function: ${body}`)
  }

  return response.json()
}

/**
 * Sends a stock alert email to administrators.
 */
export async function sendStockAlertEmail(
  adminEmail: string, 
  productName: string, 
  type: 'low_stock' | 'overstock', 
  quantity: number,
  threshold: number
) {
  const alertTitle = type === 'low_stock' ? '⚠️ Low Stock Alert' : '📈 Overstock Alert'
  const message = type === 'low_stock' 
    ? `The product <strong>${productName}</strong> is running low.` 
    : `The product <strong>${productName}</strong> has exceeded its maximum threshold.`

  const { data, error } = await resend.emails.send({
    from: process.env.RESEND_FROM || 'alerts@resend.dev',
    to: adminEmail,
    subject: `[IMS Alert] ${alertTitle}: ${productName}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: ${type === 'low_stock' ? '#ef4444' : '#f59e0b'}; margin-top: 0;">${alertTitle}</h2>
        <p style="color: #475569; line-height: 1.6;">${message}</p>
        <div style="background-color: #f8fafc; padding: 16px; border-radius: 6px; margin: 24px 0;">
          <p style="margin: 0; color: #1e293b;"><strong>Product:</strong> ${productName}</p>
          <p style="margin: 8px 0; color: #1e293b;"><strong>Current Level:</strong> ${quantity}</p>
          <p style="margin: 0; color: #1e293b;"><strong>Threshold:</strong> ${threshold}</p>
        </div>
        <div style="margin: 32px 0;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL}/inventory" 
             style="background-color: #0f172a; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 500;">
            View Inventory
          </a>
        </div>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 32px 0;" />
        <p style="color: #94a3b8; font-size: 12px;">This is an automated system notification.</p>
      </div>
    `,
  })

  if (error) {
    console.error('Failed to send alert email:', error)
  }

  return data
}
