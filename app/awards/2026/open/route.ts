import { AWARDS_2026 as E, isOpen } from '../../../../lib/awards/editions';
import { revalidateAwards } from '../../../../lib/awards/revalidate';

/* Opens the awards on the live site at the set time (owner, 20 Dec 2026: 17:00 Romania time on
 * Monday 21 December).
 *
 * Public pages are static and never refresh on a timer, so something has to tell the site that the
 * time has come. The countdown calls this when it reaches zero. Before the time it changes nothing
 * and says how long is left (the visitor's clock may be off). From the time on, it marks the awards
 * page, the homepage, the winners' pages and the sitemap stale, so the next visit rebuilds each one
 * with the winners in.
 *
 * Anyone can call it, so it can't do more than that, and it does it at most once every 15 seconds
 * per server: the pages are only rebuilt when someone visits them, so repeated calls cost little. */

const NO_STORE = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
let lastRefresh = 0;

export function POST() {
    if (!E.live) return Response.json({ open: false }, { status: 404, headers: NO_STORE });
    const now = Date.now();
    if (!isOpen(E, now)) {
        return Response.json({ open: false, wait: Date.parse(E.opensAt!) - now }, { headers: NO_STORE });
    }
    if (now - lastRefresh > 15_000) {
        lastRefresh = now;
        revalidateAwards();
    }
    return Response.json({ open: true }, { headers: NO_STORE });
}
export const GET = POST;
