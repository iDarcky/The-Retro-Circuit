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
    console_review: 'Console page, review link',
    finder_winner: 'Finder, top pick',
    finder_alternative: 'Finder, alternatives',
    best_of: 'Buying guides',
    arena_a: 'VS, left',
    arena_b: 'VS, right',
    article: 'Articles',
    brand_website: 'Brand page, official site',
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
    // A name can belong to more than one console (different brands), so keep them all.
    const byName = new Map<string, any[]>();
    for (const c of rows) byName.set(c.plain, [...(byName.get(c.plain) ?? []), c]);
    const byAsin = new Map((asins.data || []).map((v: any) => [String(v.amazon_asin).toUpperCase(), bySlug.get(one(v.consoles)?.slug)]));
    const out = (c: any) => ({ name: c.name as string, slug: c.slug as string });
    return (r: { product?: string | null; from_path?: string | null; to_path?: string | null }): { name: string; slug: string | null } => {
        const m = /^\/consoles\/([^/]+)/.exec(r.from_path || '');
        const page: any = m ? bySlug.get(m[1]) : undefined;
        const a = /\/dp\/([A-Z0-9]{10})/i.exec(r.to_path || '');
        const byLink: any = a ? byAsin.get(a[1].toUpperCase()) : undefined;
        // The button names the console it sells (data-product). Trust it over the page:
        // the "play today" box on a classic's page (PSP 3000) sells a different console
        // (Retroid Pocket 6), and that click was being counted for the PSP.
        if (r.product) {
            const named = byName.get(String(r.product).toLowerCase()) ?? [];
            const pick = named.find((c) => c === page) ?? named.find((c) => c === byLink) ?? named[0];
            if (pick) return out(pick);
            if (byLink) return out(byLink);
            if (page) return out(page);
            return { name: r.product, slug: null };
        }
        // Older clicks without a product: the Amazon listing, then the page they were on.
        if (byLink) return out(byLink);
        if (page) return out(page);
        // A search link clicked before buttons named their console (before 2 Dec 2026).
        return { name: 'Not recorded (older click)', slug: null };
    };
}

/**
 * Clicks made inside the admin are the owner's own (the "Find on Amazon" helper in the
 * console editor), not visitors. Supabase filter for queries on outbound_clicks.
 */
/** Links that are counted but are not buy clicks: official, archived, reviews, brand site. */
export const OTHER_LINK_PLACEMENTS = ['console_official', 'console_archived', 'console_review', 'brand_website'];

/** Short kind for a non-buy link click, shown after the console name in Insights. */
export const LINK_KIND: Record<string, string> = {
    console_official: 'official page',
    console_archived: 'archived page',
    console_review: 'review',
    brand_website: 'brand site',
};

export const NOT_ADMIN_PAGE = 'from_path.is.null,from_path.not.like./admin*';
