import type { ConsoleDetails } from '../types';
import { circuitScore } from '../scoring/circuit-score';
import { pickBuyTarget } from '../affiliate';

/* One ranked row, shared by the best-of pages and the chip / OS / chip-maker pages, so
 * both read as the same kind of page: a top pick, then a scoreboard. */

export interface RankItem {
    id: string;
    slug: string;
    name: string;
    brand: string;
    image: string | null;
    score: number | null;
    price: number | null;
    /** Grade for the page's system, when the page is about one ("Perfect"). */
    grade: string | null;
    buyUrl: string | null;
    buyLabel: string;
    buyDirect: boolean;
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
    const buy = pickBuyTarget({ asin: s.amazon_asin, name: c.name, manufacturer: brand, links: (c as any).links });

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
        score: cs?.score ?? null,
        price,
        grade: systemKey ? bestGrade(c, systemKey) : null,
        buyUrl: buy?.url ?? null,
        buyLabel: buy?.confidence === 'direct' ? `Buy on ${buy.vendor}` : 'Check price',
        buyDirect: buy?.confidence === 'direct',
        pros: lines((c as any).pros),
        cons: lines((c as any).cons),
        facts,
    };
}

/** Within this many points two scores count as level, and the cheaper device ranks higher. */
export const TIE_POINTS = 2;

/** Circuit Score first; price breaks near-ties; unscored devices last. */
export function byScoreThenPrice(a: RankItem, b: RankItem): number {
    if (a.score === null || b.score === null) {
        if (a.score === b.score) return (a.price ?? Infinity) - (b.price ?? Infinity);
        return a.score === null ? 1 : -1;
    }
    if (Math.abs(a.score - b.score) > TIE_POINTS) return b.score - a.score;
    const pa = a.price ?? Infinity;
    const pb = b.price ?? Infinity;
    return pa !== pb ? pa - pb : b.score - a.score;
}
