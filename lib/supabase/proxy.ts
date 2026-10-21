import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const ROLE_HOME_PAGES: Record<string, string> = {
  CLIENT: '/portal',
  PRACTITIONER: '/dashboard',
  ADMIN: '/admin',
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
  // Redirect helper
  // --------------------------------------------------

  const createRedirect = (
    targetPath: string,
    searchParams?: Record<string, string>
  ) => {
    const url = request.nextUrl.clone()

    url.pathname = targetPath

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
  // 1. Unauthenticated users cannot access protected
  //    routes
  // --------------------------------------------------

  if (isProtectedRoute && !user) {
    return createRedirect('/auth/login', {
      redirectTo: path,
    })
  }

  // --------------------------------------------------
  // 2. MFA page
  // --------------------------------------------------

  if (isMfaRoute) {
    // Not logged in → login
    if (!user) {
      return createRedirect('/auth/login')
    }

    const currentAAL = user.aal
    const maxAAL = user.max_aal

    // Already AAL2 → no reason to stay on MFA page.
    if (currentAAL === 'aal2') {
      return createRedirect('/portal')
    }

    // No MFA configured → nothing to verify.
    if (maxAAL !== 'aal2') {
      return createRedirect('/portal')
    }

    // MFA is configured and the current session is AAL1.
    // Allow the MFA page to render.
    return supabaseResponse
  }

  // --------------------------------------------------
  // 3. Authenticated users cannot access login/signup
  // --------------------------------------------------

  if (isAuthRoute && user) {
    return createRedirect('/portal')
  }

  // --------------------------------------------------
  // 4. Get role from JWT custom claim
  // --------------------------------------------------

  const userRole = user?.user_role?.toUpperCase()

  const defaultHome =
    (userRole && ROLE_HOME_PAGES[userRole]) || '/portal'

  // --------------------------------------------------
  // 5. MFA protection for protected routes
  // --------------------------------------------------

  if (user && isProtectedRoute) {
    const currentAAL = user.aal
    const maxAAL = user.max_aal

    // MFA is configured but the current session is only AAL1.
    if (
      maxAAL === 'aal2' &&
      currentAAL !== 'aal2'
    ) {
      return createRedirect('/auth/mfa', {
        redirectTo: path,
      })
    }
  }

  // --------------------------------------------------
  // 6. Role-based access control
  // --------------------------------------------------

  if (user) {
    if (
      path.startsWith('/admin') &&
      userRole !== 'ADMIN'
    ) {
      return createRedirect(defaultHome)
    }

    if (
      path.startsWith('/dashboard') &&
      userRole !== 'PRACTITIONER'
    ) {
      return createRedirect(defaultHome)
    }

    if (
      path.startsWith('/portal') &&
      userRole !== 'CLIENT'
    ) {
      return createRedirect(defaultHome)
    }
  }

  return supabaseResponse
}