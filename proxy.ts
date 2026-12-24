// Next.js 16 renamed the `middleware` file convention to `proxy` (same behaviour, runs on
// the Node.js runtime). Formerly middleware.ts.
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  try {
    const supabase = createServerClient(
      supabaseUrl,
      supabaseKey,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => {
              request.cookies.set(name, value);
            });
            response = NextResponse.next({
              request: {
                headers: request.headers,
              },
            });
            cookiesToSet.forEach(({ name, value, options }) => {
              response.cookies.set(name, value, options);
            });
          },
        },
      }
    );

    // 2. Refresh the session
    const { data: { user } } = await supabase.auth.getUser();

    const isLoginRoute = request.nextUrl.pathname.startsWith('/login');
    const isProfileRoute = request.nextUrl.pathname.startsWith('/profile');
    const isAdminRoute = request.nextUrl.pathname.startsWith('/admin') || request.nextUrl.pathname.startsWith('/design');

    // 3. Auth Redirection Logic
    const url = request.nextUrl.clone();

    // IF USER IS LOGGED IN
    if (user) {
      if (isLoginRoute) {
        url.pathname = '/profile';
        url.search = '';
        return NextResponse.redirect(url);
      }
    }
    // IF USER IS NOT LOGGED IN
    else {
      if (isProfileRoute) {
        // Back to where they were going after signing in (e.g. /profile/add?handheld=...).
        const next = request.nextUrl.pathname + request.nextUrl.search;
        url.pathname = '/login';
        url.search = next === '/profile' ? '' : `?next=${encodeURIComponent(next)}`;
        return NextResponse.redirect(url);
      }
    }

    // 4. Protect Admin Routes
    if (isAdminRoute) {
      if (!user) {
        return NextResponse.redirect(new URL('/login', request.url));
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (profileError) {
        console.error('[Middleware] Profile Fetch Error:', profileError.message);
      }

      if (!profile || profile.role !== 'admin') {
        return NextResponse.redirect(new URL('/', request.url));
      }
    }
  } catch (e) {
    console.error('[Middleware] Supabase Client Error:', e);
    // Fail closed if Supabase fails
    const isProfileRoute = request.nextUrl.pathname.startsWith('/profile');
    const isAdminRoute = request.nextUrl.pathname.startsWith('/admin') || request.nextUrl.pathname.startsWith('/design');
    if (isAdminRoute || isProfileRoute) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  // NOTE: Security headers + CSP are now set globally in next.config.mjs `headers()` so they
  // apply to every route (including fully-static, CDN-served pages) without invoking middleware.
  return response;
}

// Scoped to the auth-gated routes only, so it runs for the admin and for a player's own
// profile pages, never for visitors. Since Next 16 this file runs on Node and every call counts as Fluid
// Active CPU, so nothing public may be added here:
// - The /arena pair-order 308 moved to next.config.mjs redirects (curated pairs) and the
//   page itself (the rest), 2026-12-09.
// - The Upstash rate limit was dropped the same day: only the owner reaches these routes,
//   and it cost a Redis round trip on every admin request. Public forms keep their own
//   limits in lib/rate-limit.
export const config = {
  matcher: [
    '/admin/:path*',
    '/profile/:path*',
    '/login',
    // The design system reference is admins only (owner, 2026-12-01).
    '/design/:path*',
  ],
};
