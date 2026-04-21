'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Loader2, CheckCircle2, XCircle } from 'lucide-react'
import { useKeycloak } from '@/lib/keycloak/context'
import { getGoogleIdpHint } from '@/lib/keycloak/config'

function InviteAcceptContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')
  const [status, setStatus] = useState<'loading' | 'valid' | 'invalid' | 'expired'>('loading')
  const [inviteData, setInviteData] = useState<{ email: string; role: string } | null>(null)
  const [joining, setJoining] = useState(false)
  const { login: kcLogin } = useKeycloak()

  useEffect(() => {
    // #region agent log
    console.log('[DBG-dc41a6][H11] invite accept page mounted', {
      hasToken: Boolean(token),
    })
    // #endregion
    if (!token) {
      setStatus('invalid')
      return
    }

    const validateToken = async () => {
      try {
        const res = await fetch(`/api/invite/validate?token=${token}`)
        const data = await res.json()
        if (data.valid) {
          setStatus('valid')
          setInviteData({ email: data.email, role: data.role })
          setJoining(true)
          const bindRes = await fetch('/api/invite/pending', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token }),
          })
          if (!bindRes.ok) {
            const bindData = await bindRes.json().catch(() => ({}))
            if (bindData.error === 'Token expired') setStatus('expired')
            else setStatus('invalid')
            setJoining(false)
            return
          }
          kcLogin(getGoogleIdpHint())
        } else {
          if (data.error === 'Token expired') setStatus('expired')
          else setStatus('invalid')
        }
      } catch (error) {
        setStatus('invalid')
      }
    }

    validateToken()
  }, [token])

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <Card className="w-full max-w-md shadow-xl border-t-4 border-t-primary">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">Invitation</CardTitle>
          <CardDescription>
            Join the IMS Mirai organization
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-6 text-center">
          {status === 'loading' && (
            <div className="space-y-4">
              <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
              <p className="text-muted-foreground">Validating your invitation...</p>
            </div>
          )}

          {status === 'valid' && (
            <div className="space-y-6">
              <div className="bg-primary/10 p-4 rounded-full mx-auto w-fit">
                <CheckCircle2 className="h-10 w-10 text-primary" />
              </div>
              <div className="space-y-2">
                <p className="text-lg font-medium">You've been invited!</p>
                <p className="text-muted-foreground italic">Email: {inviteData?.email}</p>
                <p className="text-sm text-muted-foreground">
                  Redirecting to secure Keycloak login to activate your account.
                </p>
              </div>
              <Button className="w-full h-11" size="lg" disabled>
                {joining ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Redirecting to login...
                  </>
                ) : (
                  'Preparing sign-in...'
                )}
              </Button>
            </div>
          )}

          {status === 'invalid' && (
            <div className="space-y-6">
              <div className="bg-destructive/10 p-4 rounded-full mx-auto w-fit">
                <XCircle className="h-10 w-10 text-destructive" />
              </div>
              <div className="space-y-2">
                <p className="text-lg font-medium">Invalid Invitation</p>
                <p className="text-muted-foreground">
                  This invite link is invalid or has already been used.
                </p>
              </div>
              <Button onClick={() => router.push('/login')} variant="outline" className="w-full">
                Back to Login
              </Button>
            </div>
          )}

          {status === 'expired' && (
            <div className="space-y-6">
              <div className="bg-amber-100 p-4 rounded-full mx-auto w-fit">
                <XCircle className="h-10 w-10 text-amber-600" />
              </div>
              <div className="space-y-2">
                <p className="text-lg font-medium">Invite Expired</p>
                <p className="text-muted-foreground">
                  This invitation link has expired (72 hours limit).
                </p>
              </div>
              <Button onClick={() => router.push('/login')} variant="outline" className="w-full">
                Back to Login
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default function InviteAcceptPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    }>
      <InviteAcceptContent />
    </Suspense>
  )
}
