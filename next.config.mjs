import { withSentryConfig } from '@sentry/nextjs/config';
import { readFileSync } from 'node:fs';

/* One comparison, one URL, without running any code per request.
 *
 * Google once ranked the reversed order (`ayaneo-pocket-vert-vs-analogue-pocket`) of a
 * curated pair. The 308 to the sorted URL used to come from middleware, which ran on every
 * /arena request; since Next 16 that is a Node function billed as Fluid CPU. Plain config
 * redirects are answered by Vercel's router for free, so the curated pairs (the ones
 * Google sees) get one here, read from the list in lib/arena/indexable.ts. Every other
 * reversed pair is noindex and is redirected by the page itself. */
function reversedArenaRedirects() {
  const src = readFileSync(new URL('./lib/arena/indexable.ts', import.meta.url), 'utf8');
  const list = src.slice(src.indexOf('const PAIRS'), src.indexOf('];', src.indexOf('const PAIRS')));
  const out = [];
  for (const [, x, y] of list.matchAll(/\[\s*'([^']+)'\s*,\s*'([^']+)'\s*\]/g)) {
    const [a, b] = [x, y].sort();
    out.push({ source: `/arena/${b}-vs-${a}`, destination: `/arena/${a}-vs-${b}`, permanent: true });
  }
  return out;
}
// Only the packages' own folders: each sharp-linux-x64 folder also holds a symlink to
// libvips (pnpm's node_modules/@img/...), and a symlinked folder inside a function makes
// Vercel reject the whole deployment ("invalid deployment package").
const SHARP_NATIVE = [
  './node_modules/.pnpm/@img+sharp-linux-x64@*/node_modules/@img/sharp-linux-x64/**',
  './node_modules/.pnpm/@img+sharp-libvips-linux-x64@*/node_modules/@img/sharp-libvips-linux-x64/**',
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Turns on forbidden() / unauthorized() and their app/forbidden.tsx + app/unauthorized.tsx pages.
  experimental: { authInterrupts: true },
  // The link preview cards read their fonts from disk; VS pairs outside the prebuilt set
  // draw theirs on demand, so the files must travel with those functions.
  // sharp's native libvips files are loaded with dlopen, which the tracer can't see, so a
  // console added after the build (no prerendered card) failed to load sharp at runtime.
  outputFileTracingIncludes: {
    '/og/**': ['./assets/og-fonts/**', ...SHARP_NATIVE],
    '/consoles/**': ['./assets/og-fonts/**', ...SHARP_NATIVE],
    // Public profiles are drawn on their first visit: photo measuring and the link picture.
    '/u/**': ['./assets/og-fonts/**', ...SHARP_NATIVE],
    '/handhelds.json': SHARP_NATIVE,
    '/admin/preview/consoles/**': SHARP_NATIVE,
    // The admin reads the article files at request time, so they must ship with it.
    '/admin/articles': ['./content/articles/**'],
    '/admin/preview/articles/**': ['./content/articles/**'],
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**', // Allows external images from Supabase/Web
      },
    ],
  },
  async headers() {
    // Security headers + CSP are applied here (at the CDN/edge for every route) instead of in
    // middleware, so that middleware can be scoped to auth-gated routes only. This lets static
    // pages be served purely from the CDN without an Edge Middleware invocation per request.
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const isDev = process.env.NODE_ENV === 'development';

    const cspHeader = `
      default-src 'self';
      script-src 'self' 'unsafe-inline' https://gc.zgo.at${isDev ? " 'unsafe-eval'" : ''};
      style-src 'self' 'unsafe-inline';
      img-src 'self' blob: data: https:;
      font-src 'self' data:;
      connect-src 'self' ${supabaseUrl} https://theretrocircuit.goatcounter.com;
      object-src 'none';
      base-uri 'self';
      form-action 'self';
      frame-ancestors 'none';
      block-all-mixed-content;
      upgrade-insecure-requests;
    `
      .replace(/\s{2,}/g, ' ')
      .trim();

    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
          { key: 'Content-Security-Policy', value: cspHeader },
        ],
      },
    ];
  },
  async redirects() {
    return [
      ...reversedArenaRedirects(),
      // ─── Defunct legacy routes → homepage ───
      // The rankings list lives under News & Guides (Dec 2026); /best/* pages stay.
      { source: '/best', destination: '/news#rankings', permanent: true },
      { source: '/signals', destination: '/', permanent: true },
      { source: '/roadmap', destination: '/', permanent: true },
      // The old database news editor was retired (Dec 2026): guides are Markdown files, short news are Signals.
      { source: '/admin/news', destination: '/admin/articles', permanent: false },
      { source: '/archive', destination: '/', permanent: true },
      // ─── Admin: three buy-path queues merged into one tabbed screen ───
      // Not permanent: these are admin-only URLs behind auth, never indexed, and a 308
      // would be cached in your own browser if the layout changes again.
      { source: '/admin/asins', destination: '/admin/revenue?tab=asins', permanent: false },
      { source: '/admin/buy-links', destination: '/admin/revenue', permanent: false },
      { source: '/admin/links', destination: '/admin/revenue?tab=imported', permanent: false },

      { source: '/games', destination: '/', permanent: true },
      { source: '/timeline', destination: '/', permanent: true },
      { source: '/comparer', destination: '/arena', permanent: true },
      { source: '/chrono', destination: '/', permanent: true },
      { source: '/systems', destination: '/consoles', permanent: true },
      { source: '/Consoles.html', destination: '/consoles', permanent: true },

      // ─── Old singular /console → plural /consoles ───
      { source: '/console', destination: '/consoles', permanent: true },
      // Specific singular-path slug mappings (handle renames + hyphenation pre-catch-all)
      { source: '/console/steam-deck', destination: '/consoles/valve-steam-deck', permanent: true },
      { source: '/console/anbernic-rg28xx', destination: '/consoles/anbernic-rg-28xx', permanent: true },
      { source: '/console/anbernic-rg35xxsp', destination: '/consoles/anbernic-rg-35xxsp', permanent: true },
      { source: '/console/anbernic-rg35xx-h', destination: '/consoles/anbernic-rg-35xxh', permanent: true },
      { source: '/console/anbernic-rg35xx-plus', destination: '/consoles/anbernic-rg-35xx-plus', permanent: true },
      { source: '/console/anbernic-rg476h', destination: '/consoles/anbernic-rg-476h', permanent: true },
      { source: '/console/anbernic-rg477v', destination: '/consoles/anbernic-rg-477v', permanent: true },
      { source: '/console/retroid-pocket', destination: '/fabricators/retroid', permanent: true },
      { source: '/console/ds', destination: '/consoles/anbernic-rg-ds', permanent: true },
      { source: '/console/test-console', destination: '/consoles', permanent: true },
      { source: '/console/brand/:slug', destination: '/fabricators/:slug', permanent: true },
      // Catch-all for any remaining /console/<slug> → /consoles/<slug>
      { source: '/console/:path*', destination: '/consoles/:path*', permanent: true },

      // ─── Old hyphenation forms on current /consoles path ───
      { source: '/consoles/anbernic-rg28xx', destination: '/consoles/anbernic-rg-28xx', permanent: true },
      { source: '/consoles/anbernic-rg35xxsp', destination: '/consoles/anbernic-rg-35xxsp', permanent: true },
      { source: '/consoles/anbernic-rg35xx-h', destination: '/consoles/anbernic-rg-35xxh', permanent: true },
      { source: '/consoles/anbernic-rg35xx-plus', destination: '/consoles/anbernic-rg-35xx-plus', permanent: true },
      { source: '/consoles/anbernic-rg476h', destination: '/consoles/anbernic-rg-476h', permanent: true },
      { source: '/consoles/anbernic-rg477v', destination: '/consoles/anbernic-rg-477v', permanent: true },
      { source: '/consoles/rg35xx-plus', destination: '/consoles/anbernic-rg-35xx-plus', permanent: true },
      { source: '/consoles/retroid-pocket', destination: '/fabricators/retroid', permanent: true },

      {
        source: '/consoles/brand/:slug',
        destination: '/fabricators/:slug',
        permanent: true,
      },
      { source: '/consoles/k59', destination: '/consoles/kinhank-k59', permanent: true },
      { source: '/consoles/smart-pro', destination: '/consoles/trimui-smart-pro', permanent: true },
      { source: '/consoles/loki', destination: '/consoles/ayn-loki', permanent: true },
      { source: '/consoles/pocket', destination: '/consoles/analogue-pocket', permanent: true },
      { source: '/consoles/loki-max', destination: '/consoles/ayn-loki-max', permanent: true },
      { source: '/consoles/loki-zero', destination: '/consoles/ayn-loki-zero', permanent: true },
      { source: '/consoles/loki-mini-pro', destination: '/consoles/ayn-loki-mini-pro', permanent: true },
      { source: '/consoles/pocket-micro', destination: '/consoles/ayaneo-pocket-micro', permanent: true },
      { source: '/consoles/a30', destination: '/consoles/miyoo-a30', permanent: true },
      { source: '/consoles/smart-pro-s', destination: '/consoles/trimui-smart-pro-s', permanent: true },
      { source: '/consoles/pocket-4', destination: '/consoles/retroid-pocket-4', permanent: true },
      { source: '/consoles/pocket-vert', destination: '/consoles/ayaneo-pocket-vert', permanent: true },
      { source: '/consoles/pocket-s-mini', destination: '/consoles/ayaneo-pocket-s-mini', permanent: true },
      { source: '/consoles/sf2000', destination: '/consoles/data-frog-sf2000', permanent: true },
      { source: '/consoles/pocket-mini', destination: '/consoles/retroid-pocket-mini', permanent: true },
      { source: '/consoles/rg-34xxsp', destination: '/consoles/anbernic-rg-34xxsp', permanent: true },
      { source: '/consoles/mini-plus', destination: '/consoles/miyoo-mini-plus', permanent: true },
      { source: '/consoles/odin-2-portal', destination: '/consoles/ayn-odin-2-portal', permanent: true },
      { source: '/consoles/rog-ally', destination: '/consoles/asus-rog-ally', permanent: true },
      { source: '/consoles/switch', destination: '/consoles/nintendo-switch', permanent: true },
      { source: '/consoles/pocket-2s', destination: '/consoles/retroid-pocket-2s', permanent: true },
      { source: '/consoles/rg-35xxsp', destination: '/consoles/anbernic-rg-35xxsp', permanent: true },
      { source: '/consoles/pocket-1', destination: '/consoles/retroid-pocket-1', permanent: true },
      { source: '/consoles/pocket-3', destination: '/consoles/retroid-pocket-3', permanent: true },
      { source: '/consoles/pocket-g2', destination: '/consoles/retroid-pocket-g2', permanent: true },
      { source: '/consoles/pocket-classic', destination: '/consoles/retroid-pocket-classic', permanent: true },
      { source: '/consoles/thor', destination: '/consoles/ayn-thor', permanent: true },
      { source: '/consoles/rg-28xx', destination: '/consoles/anbernic-rg-28xx', permanent: true },
      { source: '/consoles/pocket-2', destination: '/consoles/retroid-pocket-2', permanent: true },
      { source: '/consoles/rg-476h', destination: '/consoles/anbernic-rg-476h', permanent: true },
      { source: '/consoles/pocket-5', destination: '/consoles/retroid-pocket-5', permanent: true },
      { source: '/consoles/rg-351m', destination: '/consoles/anbernic-rg-351m', permanent: true },
      { source: '/consoles/rg-cube', destination: '/consoles/anbernic-rg-cube', permanent: true },
      { source: '/consoles/rg-477v', destination: '/consoles/anbernic-rg-477v', permanent: true },
      { source: '/consoles/rg-40xxv', destination: '/consoles/anbernic-rg-40xxv', permanent: true },
      { source: '/consoles/pocket-2-plus', destination: '/consoles/retroid-pocket-2-plus', permanent: true },
      { source: '/consoles/rg-vita', destination: '/consoles/anbernic-rg-vita', permanent: true },
      { source: '/consoles/pocket-flip-2', destination: '/consoles/retroid-pocket-flip-2', permanent: true },
      { source: '/consoles/mini-flip', destination: '/consoles/miyoo-mini-flip', permanent: true },
      { source: '/consoles/rg-35xx-plus', destination: '/consoles/anbernic-rg-35xx-plus', permanent: true },
      { source: '/consoles/pocket-mini-v2', destination: '/consoles/retroid-pocket-mini-v2', permanent: true },
      { source: '/consoles/rg-35xxh', destination: '/consoles/anbernic-rg-35xxh', permanent: true },
      { source: '/consoles/odin-lite', destination: '/consoles/ayn-odin-lite', permanent: true },
      { source: '/consoles/rgb30', destination: '/consoles/powkiddy-rgb30', permanent: true },
      { source: '/consoles/pocket-6', destination: '/consoles/retroid-pocket-6', permanent: true },
      { source: '/consoles/odin-2-mini', destination: '/consoles/ayn-odin-2-mini', permanent: true },
      { source: '/consoles/odin-2', destination: '/consoles/ayn-odin-2', permanent: true },
      { source: '/consoles/pocket-flip', destination: '/consoles/retroid-pocket-flip', permanent: true },
      { source: '/consoles/pocket-3-plus', destination: '/consoles/retroid-pocket-3-plus', permanent: true },
      { source: '/consoles/rg-350p', destination: '/consoles/anbernic-rg-350p', permanent: true },
      { source: '/consoles/air-x', destination: '/consoles/mangmi-air-x', permanent: true },
      { source: '/consoles/pocket-max', destination: '/consoles/mangmi-pocket-max', permanent: true },
      { source: '/consoles/rg-ds', destination: '/consoles/anbernic-rg-ds', permanent: true },
      { source: '/consoles/odin', destination: '/consoles/ayn-odin', permanent: true },
      { source: '/consoles/odin-3', destination: '/consoles/ayn-odin-3', permanent: true },
      { source: '/consoles/steam-deck', destination: '/consoles/valve-steam-deck', permanent: true },
      { source: '/consoles/steam-deck-oled', destination: '/consoles/valve-steam-deck-oled', permanent: true },
      { source: '/consoles/pocket-s2', destination: '/consoles/ayaneo-pocket-s2', permanent: true },
      { source: '/consoles/pocket-air-mini', destination: '/consoles/ayaneo-pocket-air-mini', permanent: true },
      { source: '/consoles/pocket-ds', destination: '/consoles/ayaneo-pocket-ds', permanent: true },
      { source: '/consoles/pocket-s2-pro', destination: '/consoles/ayaneo-pocket-s2-pro', permanent: true },
      { source: '/consoles/pocket-dmg', destination: '/consoles/ayaneo-pocket-dmg', permanent: true },
      { source: '/consoles/pocket-micro-classic', destination: '/consoles/ayaneo-pocket-micro-classic', permanent: true },
      { source: '/consoles/pocket-ace', destination: '/consoles/ayaneo-pocket-ace', permanent: true },
      { source: '/consoles/pocket-evo', destination: '/consoles/ayaneo-pocket-evo', permanent: true },
      { source: '/consoles/pocket-air', destination: '/consoles/ayaneo-pocket-air', permanent: true },
      { source: '/consoles/pocket-s-1080p', destination: '/consoles/ayaneo-pocket-s-1080p', permanent: true },
      { source: '/consoles/pocket-fit', destination: '/consoles/konkr-pocket-fit', permanent: true },
      { source: '/consoles/smart-brick', destination: '/consoles/trimui-smart-brick', permanent: true },
      { source: '/consoles/flip', destination: '/consoles/miyoo-flip', permanent: true },
      { source: '/consoles/pocket-s-1440p', destination: '/consoles/ayaneo-pocket-s-1440p', permanent: true },
      { source: '/consoles/rg-351p', destination: '/consoles/anbernic-rg-351p', permanent: true },
      { source: '/consoles/rg-351v', destination: '/consoles/anbernic-rg-351v', permanent: true },
      { source: '/consoles/rg-351mp', destination: '/consoles/anbernic-rg-351mp', permanent: true },
      { source: '/consoles/rg-405m', destination: '/consoles/anbernic-rg-405m', permanent: true },
      { source: '/consoles/rg-405v', destination: '/consoles/anbernic-rg-405v', permanent: true },
      { source: '/consoles/mini', destination: '/consoles/miyoo-mini', permanent: true },
      { source: '/consoles/rg-350', destination: '/consoles/anbernic-rg-350', permanent: true },
      { source: '/consoles/rg-350m', destination: '/consoles/anbernic-rg-350m', permanent: true },
    ]
  },
};

// Sentry (owner, 2026-12-06): reports go through /monitoring on our own domain, so ad
// blockers don't drop them and the CSP needs no new host. Source maps upload only when
// SENTRY_AUTH_TOKEN is set in Vercel; without it the build carries on as before.
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  tunnelRoute: '/monitoring',
  silent: !process.env.CI,
  telemetry: false,
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
});
