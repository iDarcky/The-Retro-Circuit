/* Site events: what visitors type, pick and can't find, written to `site_events`.
 *
 * Client-only and fire-and-forget: a failed insert can never block or break anything.
 * Only the live site counts (previews and localhost would inflate the numbers), and
 * obvious bots are skipped. No cookies, no IP, no account: `tab` is a random id kept in
 * sessionStorage, so it ties one search or one Finder run together and dies with the tab. */

export type SiteEventName =
    | 'search' | 'search_none'
    | 'finder_answer' | 'finder_conflict' | 'finder_results' | 'finder_pick' | 'finder_restart'
    | 'not_found' | 'vs_pick'
    /** One per browser per day: new or returning (components/analytics/ReturnVisitCounter). */
    | 'visit'
    /** The awards page: open, slide, leave, reveal, why, vote, share (lib/awards/track.ts). */
    | 'awards'
    /** Articles and buying guides: opened, then how far and how long (components/analytics/ReadingTracker). */
    | 'read';

/** The last site tool used in this tab, read by the buy-click counter. */
export type Via = 'finder' | 'search' | 'vs';

const PRODUCTION_HOSTS = new Set(['theretrocircuit.com', 'www.theretrocircuit.com']);
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const TAB_KEY = 'trc-tab';
/** Set on any browser that has opened the admin: the owner's own clicks and visits don't count. */
const OWNER_KEY = 'trc-owner';

/** Marks this browser as the owner's. Called by the admin shell, which only admins reach.
 *  Also sets GoatCounter's own opt-out (`skipgc`), so the visitor count skips it too. */
export function markOwnerBrowser() {
    try {
        localStorage.setItem(OWNER_KEY, '1');
        localStorage.setItem('skipgc', 't');
    } catch { /* private mode */ }
}

export function isOwnerBrowser(): boolean {
    try { return localStorage.getItem(OWNER_KEY) === '1'; } catch { return false; }
}
const VIA_KEY = 'trc-via';

export function deviceType(): 'mobile' | 'tablet' | 'desktop' {
    const ua = navigator.userAgent;
    if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return 'tablet';
    if (/Mobi|iPhone|Android/i.test(ua)) return 'mobile';
    return 'desktop';
}

/** True on the live site for a real browser. */
export function canCount(): boolean {
    if (typeof window === 'undefined') return false;
    if (!PRODUCTION_HOSTS.has(window.location.hostname)) return false;
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return false;
    if (navigator.webdriver || /bot|crawl|spider|Headless/i.test(navigator.userAgent)) return false;
    if (isOwnerBrowser()) return false;
    return true;
}

function tabId(): string | null {
    try {
        let id = sessionStorage.getItem(TAB_KEY);
        if (!id) {
            id = Math.random().toString(36).slice(2, 12);
            sessionStorage.setItem(TAB_KEY, id);
        }
        return id;
    } catch {
        return null;
    }
}

export function setVia(via: Via) {
    try { sessionStorage.setItem(VIA_KEY, via); } catch { /* private mode */ }
}

export function getVia(): Via | null {
    try {
        const v = sessionStorage.getItem(VIA_KEY);
        return v === 'finder' || v === 'search' || v === 'vs' ? v : null;
    } catch {
        return null;
    }
}

/** Trims every string value so one event stays small (the table caps props at 1 KB). */
function clean(props: Record<string, unknown>): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(props)) {
        if (v === undefined) continue;
        if (typeof v === 'string') out[k] = v.slice(0, 120);
        else if (Array.isArray(v)) out[k] = v.slice(0, 5).map((x) => (typeof x === 'string' ? x.slice(0, 80) : x));
        else out[k] = v;
    }
    return out;
}

/** `path` only when the event is about a page that is already being left. */
export function logEvent(name: SiteEventName, props: Record<string, unknown> = {}, path?: string) {
    if (!canCount()) return;
    try {
        void fetch(`${SUPABASE_URL}/rest/v1/site_events`, {
            method: 'POST',
            keepalive: true,
            headers: {
                apikey: SUPABASE_ANON_KEY!,
                Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
                'Content-Type': 'application/json',
                Prefer: 'return=minimal',
            },
            body: JSON.stringify({
                name,
                path: (path ?? window.location.pathname).slice(0, 300) || '/',
                props: clean(props),
                tab: tabId(),
                device: deviceType(),
            }),
        }).catch(() => {});
    } catch {
        // Never let counting break the page.
    }
}
