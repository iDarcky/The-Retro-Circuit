// Next.js 16 renamed the `middleware` file convention to `proxy` (same behaviour, runs on
// the Node.js runtime). Formerly middleware.ts.
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { Redis } from '@upstash/redis';
import { Ratelimit } from '@upstash/ratelimit';

// Initialize Redis client explicitly with the Vercel KV env vars
const redisUrl = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

let ratelimit: Ratelimit | null = null;

if (redisUrl && redisToken) {
  const redis = new Redis({ url: redisUrl, token: redisToken });
  ratelimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(300, '1 m'), // 300 requests per minute to account for Next.js internal calls
    analytics: false,
    prefix: 'ratelimit:global',
  });
}

/* One comparison, one URL.
 *
 * Google ranked the reversed order (`ayaneo-pocket-vert-vs-analogue-pocket`) and ignored
 * the sorted URL the sitemap and canonical tag named, splitting signals across two
 * addresses. A redirect thrown from the page arrives after the streamed shell, so it is a
 * 200 with a client-side redirect; only middleware can answer with a real 308. Pure string
 * work, no auth or rate limiting, and the sort matches lib/arena/resolve.ts buildArenaPath. */
function arenaOrderRedirect(request: NextRequest): NextResponse | null {
  const match = request.nextUrl.pathname.match(/^\/arena\/([^/]+)$/);
  if (!match) return null;
  let segment: string;
  try { segment = decodeURIComponent(match[1]); } catch { return null; }
  const sides = segment.split('-vs-');
  if (sides.length !== 2 || !sides[0] || !sides[1]) return null;
  const sorted = [...sides].sort();
  if (sorted[0] === sides[0]) return null;
  const url = request.nextUrl.clone();
  url.pathname = `/arena/${sorted.join('-vs-')}`;
  return NextResponse.redirect(url, 308);
}

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/arena/')) {
    return arenaOrderRedirect(request) ?? NextResponse.next();
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  // Bypass rate limiting for internal Next.js requests and static assets
  const isInternal = request.nextUrl.pathname.startsWith('/_next') ||
    request.nextUrl.pathname.match(/\.(png|jpg|jpeg|gif|webp|svg|ico)$/);

  // --- 1. Global Rate Limiting ---
  if (ratelimit && !isInternal) {
    // Extract IP address from headers
    let ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip');
    if (ip) {
      ip = ip.split(',')[0].trim();
    } else {
      ip = 'anonymous'; // Fallback
    }

    try {
      const { success } = await ratelimit.limit(ip);
      if (!success) {
        return new NextResponse(
          JSON.stringify({ error: 'Too Many Requests', message: 'You have been rate limited.' }),
          { status: 429, headers: { 'Content-Type': 'application/json' } }
        );
      }
    } catch (e) {
      console.warn('Rate limit error, failing open:', e);
    }
  }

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
        return NextResponse.redirect(url);
      }
    }
    // IF USER IS NOT LOGGED IN
    else {
      if (isProfileRoute) {
        url.pathname = '/login';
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

// Scope middleware to auth-gated routes only. Static/public pages skip the Edge Middleware
// invocation entirely (no Supabase auth round-trip, no Redis rate-limit call), so they can be
// served straight from the CDN. Rate limiting and session refresh still run on gated routes;
// public form submissions have their own rate limiting (see lib/rate-limit).
export const config = {
  matcher: [
    '/admin/:path*',
    '/profile/:path*',
    '/login',
    // The design system reference is admins only (owner, 2026-12-01).
    '/design/:path*',
    // Arena only for the pair-order redirect above; it returns before auth and rate limiting.
    '/arena/:path+',
  ],
};
