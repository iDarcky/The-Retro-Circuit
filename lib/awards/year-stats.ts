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
type Row = { name: string; manufacturer: { name: string } | { name: string }[] | null; console_variants: Variant[] };

export interface YearStats {
    /** Published handhelds that shipped in the window. */
    count: number;
    stats: YearStat[];
}

const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

export async function fetchYearStats(from: string, to: string, fallback: YearStat[]): Promise<YearStats> {
    const { data, error } = await supabaseAnon
        .from('consoles')
        .select('name, manufacturer(name), console_variants(is_default, release_date, price_launch_usd, weight_g, display_type, display_tech, second_screen_size)')
        .eq('status', 'published');
    if (error || !data) return { count: 0, stats: fallback };

    const year = (data as unknown as Row[]).flatMap((r) => {
        const v = r.console_variants.find((x) => x.is_default) ?? r.console_variants[0];
        if (!v?.release_date || v.release_date < from || v.release_date > to) return [];
        const m = Array.isArray(r.manufacturer) ? r.manufacturer[0] : r.manufacturer;
        return [{
            name: `${m?.name ?? ''} ${r.name}`.trim(),
            brand: m?.name ?? '',
            price: v.price_launch_usd != null ? Number(v.price_launch_usd) : null,
            weight: v.weight_g,
            oled: /oled/i.test(`${v.display_type ?? ''} ${v.display_tech ?? ''}`),
            dual: v.second_screen_size != null && Number(v.second_screen_size) > 0,
        }];
    });
    if (!year.length) return { count: 0, stats: fallback };

    const byBrand = new Map<string, number>();
    year.forEach((h) => h.brand && byBrand.set(h.brand, (byBrand.get(h.brand) ?? 0) + 1));
    const [topBrand, topCount] = [...byBrand].sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
    const priced = year.filter((h) => h.price != null).sort((a, b) => a.price! - b.price!);
    const weighed = year.filter((h) => h.weight != null).sort((a, b) => a.weight! - b.weight!);

    const stats: YearStat[] = [
        { value: String(year.length), label: 'handhelds from this year in our catalogue' },
        { value: String(byBrand.size), label: 'brands released at least one' },
        topBrand ? { value: String(topCount), label: `from ${topBrand}, the busiest brand` } : null,
        { value: String(year.filter((h) => h.dual).length), label: 'dual-screen handhelds' },
        { value: String(year.filter((h) => h.oled).length), label: 'with an OLED screen' },
        { value: String(priced.filter((h) => h.price! < 100).length), label: 'cost under $100 at launch' },
        priced[0] ? { value: usd(priced[0].price!), label: `cheapest: ${priced[0].name}` } : null,
        priced.length ? { value: usd(priced[priced.length - 1].price!), label: `priciest: ${priced[priced.length - 1].name}` } : null,
        weighed[0] ? { value: `${weighed[0].weight} g`, label: `lightest: ${weighed[0].name}` } : null,
    ].filter((s): s is YearStat => !!s);

    return { count: year.length, stats };
}
