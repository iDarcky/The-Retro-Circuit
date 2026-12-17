/* Chip tier list (Dec 2026). One row per chip in the `chips` table; each configuration
 * links to it through console_variants.chip_id. The tier says how strong the chip is:
 * S strongest ... F weakest. NR = not ranked (original hardware such as a Game Boy or
 * PSP, and FPGA devices): a power tier means nothing there. null = not rated yet. */

export type ChipTier = 'S' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'NR';

export interface Chip {
    id?: string;
    slug: string;
    name: string;
    maker?: string | null;
    tier: ChipTier | null;
    /** Geekbench 6 multi-core. */
    cpu_score?: number | null;
    /** 3DMark Wild Life Extreme. */
    gpu_score?: number | null;
    tier_basis?: 'benchmark' | 'estimated' | 'original' | 'fpga' | null;
    note?: string | null;
    source_url?: string | null;
    aliases?: string[];
}

/** Columns to embed with a variant: `chip:chips(...)`. */
export const CHIP_EMBED = 'chip:chips(slug, name, tier, cpu_score, gpu_score, tier_basis)';

const RANK: Record<string, number> = { S: 6, A: 5, B: 4, C: 3, D: 2, E: 1, F: 0 };

/** 0 (F) to 6 (S), or null when the chip is not ranked or not rated yet. */
export function tierRank(t: string | null | undefined): number | null {
    return t && t in RANK ? RANK[t] : null;
}

/** The chip a variant row carries (Supabase returns the embed as an object or a one-item array). */
export function chipOf(v: any): Chip | null {
    const c = v?.chip;
    const one = Array.isArray(c) ? c[0] : c;
    return one && typeof one === 'object' ? (one as Chip) : null;
}

/** Ranked tier of a variant's chip, or null. */
export function variantTierRank(v: any): number | null {
    return tierRank(chipOf(v)?.tier);
}

/** Which side has the stronger chip: by tier first, then by a clear (15%+) graphics or CPU
 * score gap inside the same tier. null when it can't be told or they're equal. */
export function strongerChip(a: any, b: any): 'a' | 'b' | null {
    const ca = chipOf(a), cb = chipOf(b);
    if (!ca || !cb || ca.slug === cb.slug) return null;
    const ra = tierRank(ca.tier), rb = tierRank(cb.tier);
    if (ra === null || rb === null) return null;
    if (ra !== rb) return ra > rb ? 'a' : 'b';
    for (const k of ['gpu_score', 'cpu_score'] as const) {
        const x = ca[k], y = cb[k];
        if (x && y && Math.max(x, y) / Math.min(x, y) >= 1.15) return x > y ? 'a' : 'b';
    }
    return null;
}

/** "A tier", "Not ranked", or null when not rated yet. */
export function tierLabel(t: string | null | undefined): string | null {
    if (!t) return null;
    return t === 'NR' ? 'Not ranked' : `${t} tier`;
}

/** One plain line on what the tiers mean, for tooltips and the chip page. */
export const TIER_MEANING: Record<ChipTier, string> = {
    S: 'Top of the line. Handles Switch, PS2 and PC games with room to spare.',
    A: 'Very strong. Most Switch, PS2 and GameCube games run well.',
    B: 'Strong. PS2 and GameCube mostly fine, lighter Switch games.',
    C: 'Mid-range. Dreamcast, PSP and N64 well, some PS2 and GameCube.',
    D: 'Entry level. Up to PSP and N64, a few lighter PS2 games.',
    E: 'Budget. PS1 well, some N64, PSP and Dreamcast.',
    F: 'Basic. Best for 8-bit, 16-bit and PS1.',
    NR: 'Original hardware or FPGA: it plays its own games, so a power tier does not apply.',
};
