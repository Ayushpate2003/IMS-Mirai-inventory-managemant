# Supabase Edge Function Invite Email Setup

This project now sends invite emails through a Supabase Edge Function:
`send-invite-email`.

## 1) Install and login to Supabase CLI

```bash
npm i -g supabase
supabase login
```

## 2) Link your Supabase project

```bash
supabase link --project-ref <your-project-ref>
```

## 3) Set Edge Function secrets (on Supabase)

```bash
supabase secrets set RESEND_API_KEY=re_xxx
supabase secrets set RESEND_FROM="IMS Mirai <no-reply@yourdomain.com>"
```

## 4) Deploy the function

```bash
supabase functions deploy send-invite-email
```

## 5) App env vars (Next.js)

Ensure these are in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Notes

- `SUPABASE_SERVICE_ROLE_KEY` is server-only. Never expose it to client components.
- The invite dialog already falls back by copying the invite link if email delivery fails.
