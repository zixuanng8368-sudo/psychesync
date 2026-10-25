import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const ROLE_HOME_PAGES: Record<string, string> = {
  CLIENT: '/portal',
  PRACTITIONER: '/dashboard',
  ADMIN: '/admin/dashboard',
}

const protectedPrefixes = ['/portal', '/dashboard', '/admin']
const authPrefixes = ['/auth/login', '/auth/sign-up']

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },

        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )

          supabaseResponse = NextResponse.next({
            request,
          })

          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(
              name,
              value,
              options
            )
          )
        },
      },
    }
  )

  // Call getClaims() immediately after creating the client.
  // It validates the JWT and can refresh the session when needed.
  const { data } = await supabase.auth.getClaims()
  const user = data?.claims

  const path = request.nextUrl.pathname

  // --------------------------------------------------
  // Route checks
  // --------------------------------------------------

  const isProtectedRoute = protectedPrefixes.some(
    (prefix) =>
      path === prefix || path.startsWith(`${prefix}/`)
  )

  const isAuthRoute = authPrefixes.some(
    (prefix) =>
      path === prefix || path.startsWith(`${prefix}/`)
  )

  const isMfaRoute =
    path === '/auth/mfa' ||
    path.startsWith('/auth/mfa/')

  // --------------------------------------------------
  // User role resolution
  // --------------------------------------------------

  const userRole = (
    user?.user_role ||
    (user?.app_metadata as Record<string, unknown> | undefined)?.role ||
    (user?.user_metadata as Record<string, unknown> | undefined)?.role
  ) as string | undefined

  const normalizedRole = userRole?.toUpperCase()
  const defaultHome =
    (normalizedRole && ROLE_HOME_PAGES[normalizedRole]) || '/portal'

  // --------------------------------------------------
  // Redirect helper
  // --------------------------------------------------

  const createRedirect = (
    targetPath: string,
    searchParams?: Record<string, string>
  ) => {
    const url = new URL(targetPath, request.url)

    if (searchParams) {
      Object.entries(searchParams).forEach(([key, val]) =>
        url.searchParams.set(key, val)
      )
    }

    const redirectResponse = NextResponse.redirect(url)

    // Preserve refreshed session cookies.
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(
        cookie.name,
        cookie.value,
        cookie
      )
    })

    return redirectResponse
  }

  // --------------------------------------------------
  // 1. Unauthenticated users cannot access protected routes
  // --------------------------------------------------

  if (isProtectedRoute && !user) {
    return createRedirect('/auth/login', {
      redirectTo: path,
    })
  }

  // --------------------------------------------------
  // 2. MFA page access
  // --------------------------------------------------

  if (isMfaRoute) {
    // Not logged in → login
    if (!user) {
      return createRedirect('/auth/login')
    }

    const currentAAL = user.aal

    // Already AAL2 → no reason to stay on MFA page.
    if (currentAAL === 'aal2') {
      return createRedirect(defaultHome)
    }

    // Allow user to proceed with MFA verification
    return supabaseResponse
  }

  // --------------------------------------------------
  // 3. Authenticated users cannot access login/signup
  // --------------------------------------------------

  if (isAuthRoute && user) {
    return createRedirect(defaultHome)
  }

  // --------------------------------------------------
  // 4. Role-based access control (only when role claim is present)
  // Server-side layout guards enforce DB-level role checks
  // --------------------------------------------------

  if (user && normalizedRole) {
    if (
      path.startsWith('/admin') &&
      normalizedRole !== 'ADMIN'
    ) {
      return createRedirect(defaultHome)
    }

    if (
      path.startsWith('/dashboard') &&
      normalizedRole !== 'PRACTITIONER'
    ) {
      return createRedirect(defaultHome)
    }

    if (
      path.startsWith('/portal') &&
      normalizedRole !== 'CLIENT'
    ) {
      return createRedirect(defaultHome)
    }
  }

  return supabaseResponse
}
