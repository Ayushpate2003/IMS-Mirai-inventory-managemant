import { NextResponse, type NextRequest } from 'next/server'
import { verifyKeycloakAccessToken } from '@/lib/auth/keycloak-jwt'

function isPublicPath(pathname: string) {
  if (pathname === '/') return true
  if (pathname.startsWith('/login')) return true
  if (pathname.startsWith('/invite')) return true
  if (pathname.startsWith('/auth')) return true
  if (pathname === '/silent-check-sso.html') return true
  return false
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname

  if (pathname.startsWith('/api')) {
    return NextResponse.next()
  }

  if (isPublicPath(pathname)) {
    // #region agent log
    if (pathname.startsWith('/invite')) {
      console.log('[DBG-dc41a6][H10] middleware public invite path hit', { pathname })
    }
    // #endregion
    return NextResponse.next()
  }

  const kcToken = request.cookies.get('kc_token')?.value
  console.log('[Middleware] request gate', {
    pathname,
    hasKcToken: Boolean(kcToken),
    kcTokenPreview: kcToken?.slice(0, 8) ?? null,
  })
  // #region agent log
  console.log('[DBG-dc41a6][H8] middleware gate', {
    pathname,
    hasKcToken: Boolean(kcToken),
  })
  // #endregion
  // #region agent log
  fetch('http://127.0.0.1:7334/ingest/3c9b77ef-0988-4497-a895-367347562e0a',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'dc41a6'},body:JSON.stringify({sessionId:'dc41a6',runId:'pre-fix',hypothesisId:'H3',location:'middleware.ts:24',message:'Middleware auth gate check',data:{pathname,hasKcToken:Boolean(kcToken)},timestamp:Date.now()})}).catch(()=>{});
  // #endregion
  if (!kcToken) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  const payload = await verifyKeycloakAccessToken(kcToken)
  // #region agent log
  console.log('[DBG-dc41a6][H8] middleware token verify', {
    pathname,
    isTokenValid: Boolean(payload),
  })
  // #endregion
  // #region agent log
  fetch('http://127.0.0.1:7334/ingest/3c9b77ef-0988-4497-a895-367347562e0a',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'dc41a6'},body:JSON.stringify({sessionId:'dc41a6',runId:'pre-fix',hypothesisId:'H3',location:'middleware.ts:30',message:'Middleware token verification result',data:{pathname,isTokenValid:Boolean(payload)},timestamp:Date.now()})}).catch(()=>{});
  // #endregion
  if (!payload) {
    const redirect = NextResponse.redirect(new URL('/login', request.url))
    redirect.cookies.delete('kc_token')
    return redirect
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
