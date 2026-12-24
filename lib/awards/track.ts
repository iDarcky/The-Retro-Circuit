import { logEvent } from '../analytics/events';
import { previousPage } from '../analytics/previous-page';

/**
 * Awards page counting, in two places:
 * - GoatCounter events (dashboard, e.g. "awards-2026-revealed-best-value"). GoatCounter only
 *   loads on production (app/layout.tsx), so previews send nothing.
 * - An `awards` row in site_events, which the admin Insights page turns into the "Awards page"
 *   box (how many opened it, how far they got, what they did). Same rules as every site event:
 *   live site only, no bots, never the owner's own browser.
 * Each event is sent once per page visit.
 */

type GoatCounter = { count?: (opts: { path: string; title?: string; event?: boolean }) => void };

const sent = new Set<string>();

/** "revealed-best-value" → step "reveal", award "best-value". */
const STEPS: [prefix: string, step: string, extra?: Record<string, unknown>][] = [
    ['revealed-', 'reveal'],
    ['why-', 'why'],
    ['share-', 'share'],
    ['heart-', 'vote', { liked: true }],
    ['thumbs-down-', 'vote', { liked: false }],
];

export function trackAwards(what: string) {
    if (typeof window === 'undefined' || sent.has(what)) return;
    sent.add(what);
    const prefix = window.location.pathname.replace(/^\/|\/$/g, '').replace(/\//g, '-') || 'awards';
    try {
        (window as unknown as { goatcounter?: GoatCounter }).goatcounter?.count?.({
            path: `${prefix}-${what}`,
            title: `Awards: ${what.replace(/-/g, ' ')}`,
            event: true,
        });
    } catch {
        // Counting must never break the page.
    }
    const hit = STEPS.find(([p]) => what.startsWith(p));
    if (hit) logAwards(hit[1], { award: what.slice(hit[0].length), ...hit[2] });
}

/** One `awards` site event: open, slide, leave, or one of the steps above. */
export function logAwards(step: string, props: Record<string, unknown> = {}) {
    logEvent('awards', { step, ...props });
}

/** Where the visitor came from, in words the owner knows. */
export function awardsSource(): string {
    try {
        const utm = new URLSearchParams(window.location.search).get('utm_source');
        if (utm) return utm.toLowerCase().slice(0, 40);
        let p = previousPage();
        if (!p) {
            if (!document.referrer) return 'Typed or shared link';
            const ref = new URL(document.referrer);
            if (ref.host !== window.location.host) return ref.host.replace(/^www\./, '').slice(0, 60);
            p = ref.pathname;
        }
        if (p === '/') return 'Homepage';
        if (p === '/news') return 'News & Guides list';
        if (p.startsWith('/news/')) return 'An article';
        if (p.startsWith('/consoles/')) return 'A console page';
        if (p.startsWith('/awards')) return 'Awards page';
        return 'Another page';
    } catch {
        return 'Unknown';
    }
}
