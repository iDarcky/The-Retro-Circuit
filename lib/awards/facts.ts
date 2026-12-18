import { supabaseAnon } from '../supabase/anon';

/** What a story tile and the "Why it won" sheet show about a handheld, read at build time. */
export interface HandheldFacts {
    image?: string;
    price?: number;
    chip?: string;
    screen?: number;
    weight?: number;
    released?: string;
}

type Row = {
    slug: string;
    image_url: string | null;
    console_variants: { is_default: boolean | null; price_launch_usd: number | null; soc_name: string | null; screen_size_inch: number | null; weight_g: number | null; release_date: string | null }[];
};

/** Published handhelds only (anon client, SSG-safe). Drafts simply get no facts. */
export async function fetchHandheldFacts(slugs: string[]): Promise<Record<string, HandheldFacts>> {
    const unique = [...new Set(slugs)];
    if (!unique.length) return {};
    const { data } = await supabaseAnon
        .from('consoles')
        .select('slug, image_url, console_variants(is_default, price_launch_usd, soc_name, screen_size_inch, weight_g, release_date)')
        .in('slug', unique)
        .eq('status', 'published');
    const out: Record<string, HandheldFacts> = {};
    for (const r of (data ?? []) as Row[]) {
        const v = r.console_variants.find((x) => x.is_default) ?? r.console_variants[0];
        out[r.slug] = {
            image: r.image_url ?? undefined,
            price: v?.price_launch_usd != null ? Number(v.price_launch_usd) : undefined,
            chip: v?.soc_name ?? undefined,
            screen: v?.screen_size_inch != null ? Number(v.screen_size_inch) : undefined,
            weight: v?.weight_g ?? undefined,
            released: v?.release_date ?? undefined,
        };
    }
    return out;
}
