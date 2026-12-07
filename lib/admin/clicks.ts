/* Shared by the admin hub and the Insights page: turning a raw buy click into names
 * people recognise (shop, button, console). Server-only helpers, no 'use server'. */

/** Shop names people recognise, from the host the click went to. */
export function shopName(host: string): string {
    const h = host.toLowerCase();
    if (h === 'amazon' || h.includes('amazon.') || h === 'amzn.to') return 'Amazon';
    if (h.includes('aliexpress')) return 'AliExpress';
    return h.replace(/^www\./, '');
}

/** Button names people recognise, from data-placement. */
export const BUTTONS: Record<string, string> = {
    console_buy: 'Console page, buy button',
    console_sticky: 'Console page, sticky bar',
    console_also_at: 'Console page, "also at"',
    console_play_today: 'Console page, play today box',
    console_detail: 'Console page (old)',
    console_links: 'Console page, links',
    finder_winner: 'Finder, top pick',
    finder_alternative: 'Finder, alternatives',
    best_of: 'Buying guides',
    arena_a: 'VS, left',
    arena_b: 'VS, right',
    article: 'Articles',
};

export const buttonName = (placement: string | null | undefined) =>
    placement ? (BUTTONS[placement] ?? placement) : 'Not named (older click)';

/**
 * Which console a click was for: the button says so (newer clicks), or the page was that
 * console's page, or the link was that console's Amazon listing.
 */
export async function consoleResolver(admin: any) {
    const [consoles, asins] = await Promise.all([
        admin.from('consoles').select('name, slug'),
        admin.from('console_variants').select('amazon_asin, consoles(name, slug)').not('amazon_asin', 'is', null),
    ]);
    const bySlug = new Map((consoles.data || []).map((c: any) => [c.slug, c]));
    const byName = new Map((consoles.data || []).map((c: any) => [c.name.toLowerCase(), c]));
    const byAsin = new Map((asins.data || []).map((v: any) => {
        const c = Array.isArray(v.consoles) ? v.consoles[0] : v.consoles;
        return [String(v.amazon_asin).toUpperCase(), c];
    }));
    return (r: { product?: string | null; from_path?: string | null; to_path?: string | null }): { name: string; slug: string | null } => {
        if (r.product) { const c: any = byName.get(String(r.product).toLowerCase()); return { name: c?.name ?? r.product, slug: c?.slug ?? null }; }
        const m = /^\/consoles\/([^/]+)/.exec(r.from_path || '');
        if (m && bySlug.has(m[1])) { const c: any = bySlug.get(m[1]); return { name: c.name, slug: c.slug }; }
        const a = /\/dp\/([A-Z0-9]{10})/i.exec(r.to_path || '');
        if (a && byAsin.has(a[1].toUpperCase())) { const c: any = byAsin.get(a[1].toUpperCase()); return { name: c.name, slug: c.slug }; }
        return { name: 'Unknown (older click)', slug: null };
    };
}
