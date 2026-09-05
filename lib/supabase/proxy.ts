import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const ROLE_HOME_PAGES: Record<string, string> = {
  CLIENT: '/portal',
  PRACTITIONER: '/dashboard',
  ADMIN: '/admin',
}

const protectedPrefixes = ['/portal', '/dashboard', '/admin']
const authPrefixes = ['/auth/login', '/auth/sign-up', '/auth']

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )
  // Do not run code between createServerClient and
  // supabase.auth.getClaims(). A simple mistake could make it very hard to debug
  // issues with users being randomly logged out.
  // IMPORTANT: If you remove getClaims() and you use server-side rendering
  // with the Supabase client, your users may be randomly logged out.
  const { data } = await supabase.auth.getClaims()
  const user = data?.claims
  const path = request.nextUrl.pathname

  const userRole = (user?.user_metadata?.role as string | undefined)?.toUpperCase()
  const defaultHome = (userRole && ROLE_HOME_PAGES[userRole]) || '/portal'

  // Preserves refreshed session cookies when performing redirects
  const createRedirect = (targetPath: string, searchParams?: Record<string, string>) => {
    const url = request.nextUrl.clone()
    url.pathname = targetPath
    if (searchParams) {
      Object.entries(searchParams).forEach(([key, val]) => url.searchParams.set(key, val))
    }
    const redirectResponse = NextResponse.redirect(url)
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value, cookie)
    })
    return redirectResponse
  }

  const isProtectedRoute = protectedPrefixes.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`)
  )
  const isAuthRoute = authPrefixes.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`)
  )

  // 1. Unauthenticated users cannot access protected routes
  if (isProtectedRoute && !user) {
    return createRedirect('/auth/login', { redirectTo: path })
  }

  // 2. Authenticated users are redirected away from auth pages
  if (isAuthRoute && user) {
    return createRedirect(defaultHome)
  }

  // 3. Role-based access control
  if (user) {
    if (path.startsWith('/admin') && userRole !== 'ADMIN') {
      return createRedirect(defaultHome)
    }

    if (path.startsWith('/dashboard') && userRole !== 'PRACTITIONER' && userRole !== 'ADMIN') {
      return createRedirect(defaultHome)
    }

    if (path.startsWith('/portal') && userRole !== 'CLIENT' && userRole !== 'ADMIN') {
      return createRedirect(defaultHome)
    }
  }

  return supabaseResponse
}