import { supabaseAnon } from '../supabase/anon';
import { pickShops, type BuyTarget } from '../affiliate';
import { topPrice } from './year-stats';

/** What a story tile and the "Why it won" sheet show about a handheld, read at build time. */
export interface HandheldFacts {
    image?: string;
    /** The default configuration's launch price. */
    price?: number;
    /** The dearest configuration's launch price, when it differs from `price`. */
    priceTop?: number;
    chip?: string;
    screen?: number;
    weight?: number;
    released?: string;
    /** Real shop listings only (an ASIN or an approved link), never a search. */
    shops?: BuyTarget[];
}

type Row = {
    slug: string;
    name: string;
    image_url: string | null;
    release_status: string | null;
    manufacturer: { name: string | null } | { name: string | null }[] | null;
    links: { kind: string | null; url: string | null; label: string | null; approved: boolean | null }[] | null;
    console_variants: {
        is_default: boolean | null;
        price_launch_usd: number | null;
        soc_name: string | null;
        screen_size_inch: number | null;
        weight_g: number | null;
        release_date: string | null;
        amazon_asin: string | null;
        amazon_condition: string | null;
    }[];
};

/** Published handhelds only (anon client, SSG-safe). Drafts simply get no facts. */
export async function fetchHandheldFacts(slugs: string[]): Promise<Record<string, HandheldFacts>> {
    const unique = [...new Set(slugs)];
    if (!unique.length) return {};
    const { data } = await supabaseAnon
        .from('consoles')
        .select(
            'slug, name, image_url, release_status, manufacturer(name), links:console_links(kind, url, label, approved), console_variants(is_default, price_launch_usd, soc_name, screen_size_inch, weight_g, release_date, amazon_asin, amazon_condition)',
        )
        .in('slug', unique)
        .eq('status', 'published');
    const out: Record<string, HandheldFacts> = {};
    for (const r of (data ?? []) as unknown as Row[]) {
        const v = r.console_variants.find((x) => x.is_default) ?? r.console_variants[0];
        const brand = Array.isArray(r.manufacturer) ? r.manufacturer[0]?.name : r.manufacturer?.name;
        const shops = pickShops({
            asin: v?.amazon_asin,
            condition: v?.amazon_condition,
            name: r.name,
            manufacturer: brand,
            links: r.links,
            discontinued: r.release_status === 'discontinued',
        }).filter((s) => s.confidence === 'direct');
        const price = v?.price_launch_usd != null ? Number(v.price_launch_usd) : undefined;
        const top = topPrice(r.console_variants);
        out[r.slug] = {
            image: r.image_url ?? undefined,
            price,
            priceTop: price != null && top != null && top > price ? top : undefined,
            chip: v?.soc_name ?? undefined,
            screen: v?.screen_size_inch != null ? Number(v.screen_size_inch) : undefined,
            weight: v?.weight_g ?? undefined,
            released: v?.release_date ?? undefined,
            shops: shops.length ? shops : undefined,
        };
    }
    return out;
}
