import { Resend } from 'npm:resend@6.12.0'

type InvitePayload = {
  email?: string
  inviteLink?: string
  appName?: string
}

const resendApiKey = Deno.env.get('RESEND_API_KEY')
const resendFrom = Deno.env.get('RESEND_FROM') || 'onboarding@resend.dev'
const resend = resendApiKey ? new Resend(resendApiKey) : null

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  if (!resend) {
    return new Response(JSON.stringify({ error: 'RESEND_API_KEY is not configured in Supabase secrets' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  let payload: InvitePayload
  try {
    payload = await req.json()
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON payload' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const email = payload.email?.trim().toLowerCase()
  const inviteLink = payload.inviteLink?.trim()
  const appName = payload.appName?.trim() || 'IMS Mirai'

  if (!email || !inviteLink) {
    return new Response(JSON.stringify({ error: 'email and inviteLink are required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const { data, error } = await resend.emails.send({
    from: resendFrom,
    to: email,
    subject: `You have been invited to ${appName}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #0f172a; margin-top: 0;">Welcome to ${appName}</h2>
        <p style="color: #475569; line-height: 1.6;">An administrator has invited you to join the inventory system.</p>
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
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  return new Response(JSON.stringify({ success: true, data }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
})
