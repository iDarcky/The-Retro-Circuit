/**
 * GoatCounter events for the awards page: how far people get, which sheets they open, what
 * they share. GoatCounter only loads on production (app/layout.tsx), so previews send nothing.
 * Each event is sent once per page visit. They show in the dashboard as e.g.
 * "awards-2026-reached-golden-d-pad".
 */

type GoatCounter = { count?: (opts: { path: string; title?: string; event?: boolean }) => void };

const sent = new Set<string>();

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
}
