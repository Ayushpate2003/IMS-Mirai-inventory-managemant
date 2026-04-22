'use client'

import { useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import { Suspense } from 'react'

import { Button } from '@/components/ui/button'
import { useKeycloak } from '@/lib/keycloak/context'
import { getGoogleIdpHint } from '@/lib/keycloak/config'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

const ERROR_MESSAGES: Record<string, string> = {
  invite_invalid: 'This invite link is invalid or does not exist.',
  invite_expired: 'This invite link has expired. Please request a new one.',
  invite_already_used: 'This invite link has already been used.',
  invite_email_mismatch: 'Your Google account email does not match the invited email address.',
  invite_required:
    'Use the original invite link sent to your email, then sign in with that exact invited email address.',
  unauthorized: 'You are not authorized to access this system.',
}

function LoginContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const errorCode = searchParams.get('error')

  const {
    isReady,
    isKeycloakConfigured,
    isAuthenticated: kcAuthenticated,
    isAdmin,
    login: kcLogin,
  } = useKeycloak()

  // Show error toast if redirected back with an error param
  useEffect(() => {
    if (errorCode) {
      const message = ERROR_MESSAGES[errorCode] ?? 'Sign-in failed. Please try again.'
      toast.error(message, { duration: 6000 })
    }
  }, [errorCode])

  // If Keycloak already has a session, route by role.
  useEffect(() => {
    if (!isReady || !kcAuthenticated) return
    if (isAdmin) {
      router.replace('/admin/users')
    } else {
      router.replace('/dashboard')
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, kcAuthenticated, isAdmin])

  const handleGoogleLogin = () => {
    // #region agent log
    console.log('[DBG-dc41a6][H9] login button pressed', {
      isKeycloakConfigured,
      isReady,
    })
    // #endregion
    if (!isKeycloakConfigured) {
      toast.error(
        'Keycloak is not configured. Add NEXT_PUBLIC_KEYCLOAK_URL, REALM, and CLIENT_ID.'
      )
      return
    }
    if (!isReady) {
      toast.message('Authentication is still loading. Continuing sign-in...')
    }
    kcLogin(getGoogleIdpHint())
  }



  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold tracking-tight">Login</CardTitle>
          <CardDescription>
            Sign in to access your inventory portal
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <Button
            type="button"
            className="w-full h-11 text-base"
            disabled={!isKeycloakConfigured}
            onClick={handleGoogleLogin}
          >
            <svg className="mr-2 h-5 w-5" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512">
              <path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"></path>
            </svg>
            Sign in with Google
          </Button>
        </CardContent>
        <CardFooter className="flex flex-col space-y-4 text-center">
          <div className="text-sm text-muted-foreground">
            Don't have an account? Contact your administrator for an invite.
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center" />}>
      <LoginContent />
    </Suspense>
  )
}
