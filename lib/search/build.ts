import { supabaseAnon } from '../supabase/anon';
import { BEST_OF_COLLECTIONS } from '../bestof/collections';
import { getArticles } from '../articles';
import { INDEXABLE_ARENA_SIDES } from '../arena/indexable';
import type { SearchConsole, SearchBrand, SearchGuide, SearchIndex, SystemKey } from './types';

/* Builds the search index from published data. Server only: runs when
 * /search-index.json is generated or revalidated, never per keystroke. */

const GRADE: Record<string, number> = { Unplayable: 0, Struggles: 1, Playable: 2, Great: 3, Perfect: 4 };

/** emulation_profiles column for each system the search knows. */
const SYSTEM_COLUMNS: Record<SystemKey, string> = {
    ps1: 'ps1_state', n64: 'n64_state', dreamcast: 'dreamcast_state', saturn: 'saturn_state',
    nds: 'nds_state', psp: 'psp_state', x3ds: 'x3ds_state', vita: 'vita_state',
    ps2: 'ps2_state', gamecube: 'gamecube_state', wii: 'wii_state', wiiu: 'wii_u',
    switch: 'switch_state', ps3: 'ps3_state',
    gb: 'gb_state', gbc: 'gbc_state', gba: 'gba_state', nes: 'nes_state', snes: 'snes_state', genesis: 'genesis_state',
};

/** Shown when search opens, in this order, if published. Picked from search demand. */
const POPULAR = [
    'retroid-pocket-6', 'ayn-thor', 'anbernic-rg-35xxsp', 'analogue-pocket',
    'retroid-pocket-5', 'ayn-odin-3', 'anbernic-rg-ds', 'retroid-pocket-g2',
];

const one = <T,>(x: T | T[] | null | undefined): T | null => (Array.isArray(x) ? x[0] ?? null : x ?? null);

async function buildConsoles(): Promise<SearchConsole[]> {
    const cols = Object.values(SYSTEM_COLUMNS).join(', ');
    const { data, error } = await supabaseAnon
        .from('consoles')
        .select(`slug, name, image_url, form_factor, device_category,
            manufacturer:manufacturer(name, slug),
            variants:console_variants(price_launch_usd, soc_name, screen_size_inch, model_no, os_family,
                emulation_profiles(${cols}))`)
        .eq('status', 'published')
        .order('name');
    if (error) throw new Error(`search index: consoles query failed: ${error.message}`);

    return (data ?? []).map((c: any) => {
        const m = one<any>(c.manufacturer);
        const variants: any[] = c.variants ?? [];
        const prices = variants.map((v) => Number(v.price_launch_usd)).filter((p) => p >= 20);
        const emu: Partial<Record<SystemKey, number>> = {};
        for (const v of variants) {
            const profile = one<any>(v.emulation_profiles);
            if (!profile) continue;
            for (const [key, col] of Object.entries(SYSTEM_COLUMNS) as [SystemKey, string][]) {
                const g = GRADE[profile[col] as string];
                if (g !== undefined && (emu[key] === undefined || g > emu[key]!)) emu[key] = g;
            }
        }
        const uniq = (xs: any[]) => [...new Set(xs.filter(Boolean).map(String))];
        const screens = variants.map((v) => Number(v.screen_size_inch)).filter((n) => n > 0);
        const pop = POPULAR.indexOf(c.slug);
        return {
            slug: c.slug,
            name: c.name,
            brand: m?.name ?? '',
            brandSlug: m?.slug ?? '',
            image: c.image_url ?? null,
            kind: c.device_category ?? null,
            shape: c.form_factor ?? null,
            price: prices.length ? Math.round(Math.min(...prices)) : null,
            configs: variants.length,
            chips: uniq(variants.map((v) => v.soc_name)),
            screen: screens.length ? Math.max(...screens) : null,
            models: uniq(variants.map((v) => v.model_no)),
            os: uniq(variants.map((v) => v.os_family)).join(' / ') || null,
            emu,
            ...(pop >= 0 ? { popular: pop } : {}),
        };
    });
}

async function buildBrands(consoles: SearchConsole[]): Promise<SearchBrand[]> {
    // Only brands with a published console: the rest lead to an empty page.
    const counts = new Map<string, number>();
    for (const c of consoles) if (c.brandSlug) counts.set(c.brandSlug, (counts.get(c.brandSlug) ?? 0) + 1);
    if (!counts.size) return [];
    const { data } = await supabaseAnon.from('manufacturer').select('slug, name, image_url').in('slug', [...counts.keys()]);
    return (data ?? []).map((b: any) => ({ slug: b.slug, name: b.name, image: b.image_url ?? null, count: counts.get(b.slug) ?? 0 }));
}

function buildGuides(consoles: SearchConsole[]): SearchGuide[] {
    const photo = (slug?: string) => consoles.find((c) => c.slug === slug)?.image ?? null;
    const best: SearchGuide[] = BEST_OF_COLLECTIONS.map((c) => {
        const s = c.slug;
        const price = s.match(/under-(\d+)/);
        const system = (['ps2', 'gamecube', 'psp'] as SystemKey[]).find((k) => s.includes(`-${k}-`));
        const shape = s.includes('clamshell') ? 'Clamshell' : s.includes('vertical') ? 'Vertical' : undefined;
        return {
            href: `/best/${s}`,
            title: c.title,
            keywords: s.replace(/-/g, ' '),
            kind: 'best' as const,
            blurb: c.description,
            image: null,
            ...(price ? { maxPrice: Number(price[1]) } : {}),
            ...(system ? { system } : {}),
            ...(shape ? { shape } : {}),
        };
    });
    const articles: SearchGuide[] = getArticles().map((a) => ({
        href: `/news/${a.slug}`,
        title: a.title,
        keywords: `${a.description ?? ''} ${a.consoles.join(' ').replace(/-/g, ' ')}`,
        kind: 'article' as const,
        blurb: a.description ?? '',
        image: a.image ?? photo(a.cover ?? a.consoles[0]),
    }));
    return [...best, ...articles];
}

export async function buildSearchIndex(): Promise<SearchIndex> {
    const consoles = await buildConsoles();
    const brands = await buildBrands(consoles);
    const published = new Set(consoles.map((c) => c.slug));
    const pairs = INDEXABLE_ARENA_SIDES.filter(([a, b]) => published.has(a) && published.has(b)).map(([a, b]) => [a, b] as [string, string]);
    return { consoles, brands, guides: buildGuides(consoles), pairs };
}
