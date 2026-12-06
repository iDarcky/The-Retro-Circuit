/* Shared Sentry settings (owner, 2026-12-06): error reports only, from the live site only.
 * Nothing is sent until NEXT_PUBLIC_SENTRY_DSN is set in Vercel. No session replay, no
 * performance tracing, no IP addresses or cookies (sendDefaultPii off), to stay on the free plan
 * and keep visitors' data out of it. */
export const sentryOptions = {
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    enabled: !!process.env.NEXT_PUBLIC_SENTRY_DSN && process.env.NEXT_PUBLIC_VERCEL_ENV === 'production',
    environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? 'development',
    sendDefaultPii: false,
    tracesSampleRate: 0,
    // Noise from browser extensions and old cached pages, not our bugs.
    ignoreErrors: [
        'ResizeObserver loop limit exceeded',
        'ResizeObserver loop completed with undelivered notifications',
        'ChunkLoadError',
        'Loading chunk',
        'Failed to fetch dynamically imported module',
    ],
};
