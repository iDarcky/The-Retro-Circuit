import { NextRequest, NextResponse } from 'next/server';
import { amazonUrlForCountry } from '../../../lib/affiliate';

/**
 * Sends an Amazon buy click to the visitor's own Amazon store.
 *
 * Pages are static, so they can't know where a visitor is. This tiny route runs only
 * when someone clicks a buy button: it reads Vercel's country header and redirects to
 * that country's store with that store's Associates tag (config/affiliates.ts). Countries
 * without a tag go to amazon.com, as before.
 *
 * Links only point here once at least one non-US store has a tag; until then buttons
 * go straight to amazon.com and this route is unused.
 */
export const dynamic = 'force-dynamic';

const ASIN = /^[A-Z0-9]{10}$/i;

export function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const asinParam = sp.get('asin');
  const asin = asinParam && ASIN.test(asinParam) ? asinParam : null;
  const query = (sp.get('q') || '').slice(0, 150).trim() || null;
  const country = request.headers.get('x-vercel-ip-country');

  const target = amazonUrlForCountry(country, asin, query);
  const res = NextResponse.redirect(target, 302);
  // Per-visitor answer: never cache it at the edge or in the browser.
  res.headers.set('Cache-Control', 'private, no-store');
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
}
