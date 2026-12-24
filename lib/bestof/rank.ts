import type { ConsoleDetails } from '../types';
import { circuitScore } from '../scoring/circuit-score';
import { pickShops, type BuyTarget } from '../affiliate';

/* One ranked row, shared by the best-of pages and the chip / OS / chip-maker pages, so
 * both read as the same kind of page: a top pick, then a scoreboard. */

export interface RankItem {
    id: string;
    slug: string;
    name: string;
    brand: string;
    image: string | null;
    /** `consoles.device_category`: the colour behind the photo. */
    kind: string | null;
    score: number | null;
    price: number | null;
    /** Grade for the page's system, when the page is about one ("Perfect"). */
    grade: string | null;
    /** Amazon and AliExpress, equal (or one Amazon search when neither is known). */
    shops: BuyTarget[];
    pros: string[];
    cons: string[];
    facts: string[];
}

const STATE_RANK: Record<string, number> = { Perfect: 4, Great: 3, Playable: 2, Struggles: 1, Unplayable: 0 };

/** The best grade any configuration gets for one system. */
export function bestGrade(c: ConsoleDetails, key: string): string | null {
    let best: string | null = null;
    for (const v of ((c as any).variants || []) as any[]) {
        const p = v.emulation_profile || (Array.isArray(v.emulation_profiles) ? v.emulation_profiles[0] : v.emulation_profiles);
        const g = p?.[key];
        if (!g) continue;
        if (best === null || (STATE_RANK[g] ?? -1) > (STATE_RANK[best] ?? -1)) best = g;
    }
    return best;
}

const lines = (xs: unknown): string[] =>
    Array.isArray(xs) ? (xs.filter((x) => typeof x === 'string' && x.trim()) as string[]) : [];

export function toRankItem(c: ConsoleDetails, systemKey?: string | null): RankItem {
    const s: any = (c as any).specs || {};
    const profile = s.emulation_profile || (Array.isArray(s.emulation_profiles) ? s.emulation_profiles[0] : s.emulation_profiles);
    const cs = circuitScore(profile, c.setup_ease_score, c.community_score);
    const price = typeof s.price_launch_usd === 'number' && s.price_launch_usd > 0 ? s.price_launch_usd : null;
    const brand = c.manufacturer?.name ?? '';
    const shops = pickShops({ asin: s.amazon_asin, condition: s.amazon_condition, discontinued: (c as any).release_status === 'discontinued', name: c.name, manufacturer: brand, links: (c as any).links });

    // Facts for the top-pick card when no pros are written yet: plain specs, no adjectives.
    const facts: string[] = [];
    if (s.screen_size_inch) facts.push(`${s.screen_size_inch}" ${s.display_type ? `${String(s.display_type).replace(/\s*touchscreen/i, '')} ` : ''}screen${s.refresh_rate_hz >= 90 ? ` at ${s.refresh_rate_hz} Hz` : ''}`);
    if (s.soc_name) facts.push(`${s.soc_name} chip`);
    if (s.battery_capacity_mah) facts.push(`${Number(s.battery_capacity_mah).toLocaleString('en-US')} mAh battery`);

    return {
        id: c.id,
        slug: c.slug,
        name: c.name,
        brand,
        image: c.image_url || s.image_url || null,
        kind: c.device_category ?? null,
        score: cs?.score ?? null,
        price,
        grade: systemKey ? bestGrade(c, systemKey) : null,
        shops,
        pros: lines((c as any).pros),
        cons: lines((c as any).cons),
        facts,
    };
}

/** Circuit Score first; the cheaper device wins an equal score; unscored devices last.
 *  (A "within N points" tie rule is not transitive and scrambles a sort.) */
export function byScoreThenPrice(a: RankItem, b: RankItem): number {
    const sa = a.score ?? -1;
    const sb = b.score ?? -1;
    if (sa !== sb) return sb - sa;
    return (a.price ?? Infinity) - (b.price ?? Infinity);
}
