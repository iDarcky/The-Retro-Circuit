import { AWARDS_2026, type AwardsEdition } from './editions';

export interface AwardBadge {
    /** e.g. "Golden D-Pad Awards 2026" */
    edition: string;
    /** e.g. "Best value" or "The Golden D-Pad" */
    award: string;
    /** e.g. "Handheld of the year" */
    subtitle?: string;
    href: string;
}

const EDITIONS: AwardsEdition[] = [AWARDS_2026];

/** Awards that are jokes at the winner's expense don't go on its page. */
const NOT_A_BADGE = new Set(['flop-of-the-year']);

/**
 * The awards a console won, for a badge on its page. Only the Golden D-Pad and the main awards
 * (the specials are jokes or go to brands). An edition that isn't live yet only shows on
 * preview deployments, like the awards page itself.
 */
export function awardBadgesFor(slug: string): AwardBadge[] {
    const preview = process.env.VERCEL_ENV !== 'production';
    const out: AwardBadge[] = [];
    for (const e of EDITIONS) {
        if (!e.live && !preview) continue;
        for (const a of [e.goldenDPad, ...e.main]) {
            if (NOT_A_BADGE.has(a.id) || !a.winners.some((w) => w.slug === slug)) continue;
            out.push({
                edition: `Golden D-Pad Awards ${e.year}`,
                award: a.name,
                subtitle: a.subtitle,
                href: `/awards/${e.year}#${a.id}`,
            });
        }
    }
    return out;
}

/**
 * The awards the homepage points to: the newest edition that is live, or on preview deployments
 * the newest one being built. Null when there is nothing to show (so production shows nothing
 * until `live` is flipped).
 */
export function featuredAwards(): { year: number; href: string } | null {
    const preview = process.env.VERCEL_ENV !== 'production';
    const e = [...EDITIONS].sort((a, b) => b.year - a.year).find((x) => x.live || preview);
    return e ? { year: e.year, href: `/awards/${e.year}` } : null;
}
