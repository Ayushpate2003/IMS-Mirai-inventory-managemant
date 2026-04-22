'use client'

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import Keycloak from 'keycloak-js'
import { getKeycloakConfig } from './config'

export interface KeycloakUser {
  email?: string
  name?: string
  picture?: string
  keycloakId?: string
}

interface KeycloakContextType {
  isReady: boolean
  isKeycloakConfigured: boolean
  isAuthenticated: boolean
  user: KeycloakUser | null
  isAdmin: boolean
  login: (idpHint?: string) => void
  logout: () => void
}

const KeycloakContext = createContext<KeycloakContextType>({
  isReady: false,
  isKeycloakConfigured: false,
  isAuthenticated: false,
  user: null,
  isAdmin: false,
  login: () => {},
  logout: () => {},
})

async function postKcTokenCookie(token: string) {
  const res = await fetch('/api/auth/set-kc-cookie', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ token }),
  })
  if (!res.ok) {
    console.error('[Keycloak] Failed to set session cookie', await res.text())
  }
}

export function KeycloakAuthProvider({ children }: { children: React.ReactNode }) {
  const keycloakRef = useRef<Keycloak | null>(null)
  const [isReady, setIsReady] = useState(false)
  const [isKeycloakConfigured, setIsKeycloakConfigured] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [user, setUser] = useState<KeycloakUser | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    const initKeycloak = async () => {
      const config = getKeycloakConfig()
      setIsKeycloakConfigured(config.isConfigured)
      // #region agent log
      console.log('[DBG-dc41a6][H9] keycloak config loaded', {
        isConfigured: config.isConfigured,
        hasUrl: Boolean(config.url),
        hasRealm: Boolean(config.realm),
        hasClientId: Boolean(config.clientId),
      })
      // #endregion

      // If Keycloak isn't configured in env, skip initialization
      if (!config.isConfigured || !config.url || !config.realm || !config.clientId) {
        setIsReady(true)
        return
      }

      try {
        const keycloak = new Keycloak({
          url: config.url,
          realm: config.realm,
          clientId: config.clientId,
        })
        keycloakRef.current = keycloak

        const redirectUri = `${window.location.origin}/auth/keycloak-callback`

        const authenticated = await keycloak.init({
          onLoad: 'check-sso',
          redirectUri,
          // Use query params (?code=) so /auth/keycloak-callback and Next.js see the OAuth response.
          responseMode: 'query',
          silentCheckSsoRedirectUri: `${window.location.origin}/silent-check-sso.html`,
          // Avoid noisy iframe fallbacks when third-party cookies are blocked (common in dev).
          silentCheckSsoFallback: false,
          pkceMethod: 'S256',
        })

        if (authenticated && keycloak.token) {
          // #region agent log
          fetch('http://127.0.0.1:7334/ingest/3c9b77ef-0988-4497-a895-367347562e0a',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'dc41a6'},body:JSON.stringify({sessionId:'dc41a6',runId:'pre-fix',hypothesisId:'H1',location:'lib/keycloak/context.tsx:93',message:'Keycloak authenticated in client init',data:{hasToken:Boolean(keycloak.token),hasIdToken:Boolean(keycloak.idToken)},timestamp:Date.now()})}).catch(()=>{});
          // #endregion
          await postKcTokenCookie(keycloak.token)

          // Store id_token via secure server-side cookie (not sessionStorage)
          if (keycloak.idToken) {
            await fetch('/api/auth/set-kc-id-token', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'same-origin',
              body: JSON.stringify({ idToken: keycloak.idToken }),
            })
          }

          // Fetch access policy from backend (reads pending_invite_token httpOnly cookie).
          const response = await fetch('/api/auth/keycloak-check', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${keycloak.token}`
            },
            credentials: 'same-origin'
          })

          const data = await response.json()
          // #region agent log
          fetch('http://127.0.0.1:7334/ingest/3c9b77ef-0988-4497-a895-367347562e0a',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'dc41a6'},body:JSON.stringify({sessionId:'dc41a6',runId:'pre-fix',hypothesisId:'H2',location:'lib/keycloak/context.tsx:116',message:'keycloak-check response on client',data:{status:response.status,allowed:Boolean(data?.allowed),errorCode:data?.error ?? null,isAdmin:Boolean(data?.isAdmin)},timestamp:Date.now()})}).catch(()=>{});
          // #endregion

          if (!response.ok || !data.allowed) {
            console.warn('[Keycloak] Access denied:', data.error)
            // Map server error codes to user-facing query params
            const INVITE_ERRORS = new Set([
              'invite_invalid', 'invite_expired',
              'invite_already_used', 'invite_email_mismatch',
              'invite_required',
            ])
            const errorParam = INVITE_ERRORS.has(data.error)
              ? data.error
              : 'unauthorized'

            await fetch('/api/auth/clear-kc-cookie', {
              method: 'POST',
              credentials: 'same-origin',
            })
            setIsAuthenticated(false)
            setIsAdmin(false)
            setUser(null)

            const targetPath = `/login?error=${errorParam}`
            const currentPath = window.location.pathname + window.location.search
            
            if (currentPath !== targetPath) {
              window.location.replace(targetPath)
            }
            return
          }

          setIsAuthenticated(true)
          setIsAdmin(data.isAdmin || false)

          const parsedToken = keycloak.idTokenParsed as any
          if (parsedToken) {
            setUser({
              email: parsedToken.email,
              name: parsedToken.name || parsedToken.preferred_username,
              picture: parsedToken.picture,
              keycloakId: parsedToken.sub,
            })
          }
        }
      } catch (error) {
        console.error('Failed to initialize Keycloak', error)
      } finally {
        setIsReady(true)
      }
    }

    initKeycloak()
  }, [])

  // Refresh access token before expiry and sync httpOnly cookie for server-side getSession().
  useEffect(() => {
    if (!isKeycloakConfigured || !isAuthenticated) return

    const tick = async () => {
      const kc = keycloakRef.current
      if (!kc?.authenticated) return
      try {
        const refreshed = await kc.updateToken(30)
        if (refreshed && kc.token) {
          await postKcTokenCookie(kc.token)
        }
      } catch (e) {
        console.warn('[Keycloak] Token refresh failed', e)
      }
    }

    const id = window.setInterval(() => {
      void tick()
    }, 30_000)

    return () => window.clearInterval(id)
  }, [isAuthenticated, isKeycloakConfigured])

  const login = useCallback((idpHint?: string) => {
    const config = getKeycloakConfig()
    if (!config.isConfigured) return

    const kc = keycloakRef.current
    if (!kc) {
      console.warn(
        '[Keycloak] Client not ready yet. Wait for initialization before signing in.'
      )
      return
    }

    const redirectUri = `${window.location.origin}/auth/keycloak-callback`

    void kc.login(idpHint ? { idpHint, redirectUri } : { redirectUri })
  }, [])

  const logout = async () => {
    // id_token is now in a server-managed cookie; fetch it before clearing
    let idToken: string | undefined
    try {
      const r = await fetch('/api/auth/get-kc-id-token')
      if (r.ok) idToken = (await r.json()).idToken
    } catch { /* ignore */ }
    await fetch('/api/auth/clear-kc-cookie', {
      method: 'POST',
      credentials: 'same-origin',
    })
    // Clear the id_token cookie too
    await fetch('/api/auth/set-kc-id-token', {
      method: 'DELETE',
      credentials: 'same-origin',
    })

    const kc = keycloakRef.current
    if (kc) {
      try {
        await kc.logout({ redirectUri: `${window.location.origin}/login` })
        return
      } catch (error) {
        console.warn('[Keycloak] Adapter logout failed, falling back to URL logout', error)
      }
    }

    const config = getKeycloakConfig()
    if (!config.url || !config.realm) {
      window.location.href = '/login'
      return
    }

    const params = new URLSearchParams({
      post_logout_redirect_uri: `${window.location.origin}/login`,
    })
    if (config.clientId) params.set('client_id', config.clientId)
    if (idToken) params.set('id_token_hint', idToken)

    window.location.href = `${config.url}/realms/${config.realm}/protocol/openid-connect/logout?${params.toString()}`
  }

  return (
    <KeycloakContext.Provider
      value={{
        isReady,
        isKeycloakConfigured,
        isAuthenticated,
        user,
        isAdmin,
        login,
        logout,
      }}
    >
      {children}
    </KeycloakContext.Provider>
  )
}

export const useKeycloak = () => useContext(KeycloakContext)
