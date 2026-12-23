import { supabaseAnon } from '../supabase/anon';
import type { YearStat } from './editions';

/**
 * "A year in handhelds" numbers, counted at build time from the published catalogue, so they
 * stay right as handhelds are added. A handheld counts for the year when its default
 * configuration shipped inside the edition's window.
 */

type Variant = {
    is_default: boolean | null;
    release_date: string | null;
    price_launch_usd: number | string | null;
    weight_g: number | null;
    display_type: string | null;
    display_tech: string | null;
    second_screen_size: number | string | null;
};
type Row = { name: string; slug: string; image_url: string | null; manufacturer: { name: string } | { name: string }[] | null; console_variants: Variant[] };

/** One handheld of the year, for the "Every handheld of the year" slide. */
export interface YearHandheld {
    name: string;
    brand: string;
    slug: string;
    image?: string;
    released: string;
}

export interface YearStats {
    /** Published handhelds that shipped in the window. */
    count: number;
    stats: YearStat[];
    /** The same handhelds, oldest release first. */
    list: YearHandheld[];
}

const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

/** The highest launch price across a handheld's configurations, or null when none has one. */
export function topPrice(variants: { price_launch_usd: number | string | null }[]): number | null {
    const prices = variants.flatMap((x) => (x.price_launch_usd != null ? [Number(x.price_launch_usd)] : []));
    return prices.length ? Math.max(...prices) : null;
}

export async function fetchYearStats(from: string, to: string, fallback: YearStat[]): Promise<YearStats> {
    const { data, error } = await supabaseAnon
        .from('consoles')
        .select('name, slug, image_url, manufacturer(name), console_variants(is_default, release_date, price_launch_usd, weight_g, display_type, display_tech, second_screen_size)')
        .eq('status', 'published');
    if (error || !data) return { count: 0, stats: fallback, list: [] };

    const year = (data as unknown as Row[]).flatMap((r) => {
        const v = r.console_variants.find((x) => x.is_default) ?? r.console_variants[0];
        if (!v?.release_date || v.release_date < from || v.release_date > to) return [];
        const m = Array.isArray(r.manufacturer) ? r.manufacturer[0] : r.manufacturer;
        return [{
            name: `${m?.name ?? ''} ${r.name}`.trim(),
            model: r.name,
            slug: r.slug,
            image: r.image_url ?? undefined,
            released: v.release_date,
            brand: m?.name ?? '',
            price: v.price_launch_usd != null ? Number(v.price_launch_usd) : null,
            // The dearest configuration, for "priciest": the Ayaneo Next 2 starts at $2,999 and tops out at $5,299.
            top: topPrice(r.console_variants),
            weight: v.weight_g,
            oled: /oled/i.test(`${v.display_type ?? ''} ${v.display_tech ?? ''}`),
            dual: v.second_screen_size != null && Number(v.second_screen_size) > 0,
        }];
    });
    if (!year.length) return { count: 0, stats: fallback, list: [] };

    const byBrand = new Map<string, number>();
    year.forEach((h) => h.brand && byBrand.set(h.brand, (byBrand.get(h.brand) ?? 0) + 1));
    const [topBrand, topCount] = [...byBrand].sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
    const priced = year.filter((h) => h.price != null).sort((a, b) => a.price! - b.price!);
    const dearest = year.filter((h) => h.top != null).sort((a, b) => b.top! - a.top!)[0];
    const weighed = year.filter((h) => h.weight != null).sort((a, b) => a.weight! - b.weight!);

    const stats: YearStat[] = [
        { value: String(year.length), label: 'handhelds from this year in our catalogue' },
        { value: String(byBrand.size), label: 'brands released at least one' },
        topBrand ? { value: String(topCount), label: `from ${topBrand}, the busiest brand` } : null,
        { value: String(year.filter((h) => h.dual).length), label: 'dual-screen handhelds' },
        { value: String(year.filter((h) => h.oled).length), label: 'with an OLED screen' },
        { value: String(priced.filter((h) => h.price! < 100).length), label: 'cost under $100 at launch' },
        priced[0] ? { value: usd(priced[0].price!), label: `cheapest: ${priced[0].name}` } : null,
        dearest ? { value: usd(dearest.top!), label: `priciest: ${dearest.name}` } : null,
        weighed[0] ? { value: `${weighed[0].weight} g`, label: `lightest: ${weighed[0].name}` } : null,
    ].filter((s): s is YearStat => !!s);

    const list = [...year]
        .sort((a, b) => a.released.localeCompare(b.released) || a.name.localeCompare(b.name))
        .map((h) => ({ name: h.model, brand: h.brand, slug: h.slug, image: h.image, released: h.released }));

    return { count: year.length, stats, list };
}
