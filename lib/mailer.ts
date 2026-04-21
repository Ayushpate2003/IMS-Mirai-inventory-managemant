import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

/**
 * Sends an invite email via Resend.
 */
export async function sendInviteEmail(email: string, token: string) {
  if (!process.env.RESEND_API_KEY) {
    throw new Error('RESEND_API_KEY is not configured')
  }

  const inviteLink = `${process.env.NEXT_PUBLIC_APP_URL}/invite/accept?token=${token}`

  const { data, error } = await resend.emails.send({
    from: process.env.RESEND_FROM || 'onboarding@resend.dev',
    to: email,
    subject: 'You have been invited to IMS Mirai',
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #0f172a; margin-top: 0;">Welcome to IMS Mirai</h2>
        <p style="color: #475569; line-height: 1.6;">An administrator has invited you to join the Inventory Management System.</p>
        <div style="margin: 32px 0;">
          <a href="${inviteLink}" 
             style="background-color: #0f172a; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 500;">
            Accept Invitation
          </a>
        </div>
        <p style="color: #64748b; font-size: 14px;">This invite link will expire in 72 hours.</p>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 32px 0;" />
        <p style="color: #94a3b8; font-size: 12px;">If you weren't expecting this invite, you can safely ignore this email.</p>
      </div>
    `,
  })

  if (error) {
    throw new Error(`Failed to send email: ${error.message}`)
  }

  return data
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
