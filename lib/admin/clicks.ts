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
    console_official: 'Console page, official page',
    console_archived: 'Console page, archived official page',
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
        admin.from('consoles').select('name, slug, manufacturer(name)'),
        admin.from('console_variants').select('amazon_asin, consoles(slug)').not('amazon_asin', 'is', null),
    ]);
    // Brand + name ("KONKR Pocket Block"), so a click reads on its own (owner, 2026-12-08).
    // Names that already start with the brand are left as they are.
    const one = (x: any) => (Array.isArray(x) ? x[0] : x);
    const rows = (consoles.data || []).map((c: any) => {
        const brand = String(one(c.manufacturer)?.name ?? '').trim();
        const full = brand && !c.name.toLowerCase().startsWith(brand.toLowerCase()) ? `${brand} ${c.name}` : c.name;
        return { name: full as string, slug: c.slug as string, plain: String(c.name).toLowerCase() };
    });
    const bySlug = new Map(rows.map((c: any) => [c.slug, c]));
    const byName = new Map(rows.map((c: any) => [c.plain, c]));
    const byAsin = new Map((asins.data || []).map((v: any) => [String(v.amazon_asin).toUpperCase(), bySlug.get(one(v.consoles)?.slug)]));
    return (r: { product?: string | null; from_path?: string | null; to_path?: string | null }): { name: string; slug: string | null } => {
        // On a console's own page the page says which console it was; names can repeat across brands.
        const m = /^\/consoles\/([^/]+)/.exec(r.from_path || '');
        if (m && bySlug.has(m[1])) { const c: any = bySlug.get(m[1]); return { name: c.name, slug: c.slug }; }
        if (r.product) { const c: any = byName.get(String(r.product).toLowerCase()); return { name: c?.name ?? r.product, slug: c?.slug ?? null }; }
        const a = /\/dp\/([A-Z0-9]{10})/i.exec(r.to_path || '');
        if (a && byAsin.get(a[1].toUpperCase())) { const c: any = byAsin.get(a[1].toUpperCase()); return { name: c.name, slug: c.slug }; }
        return { name: 'Unknown (older click)', slug: null };
    };
}
