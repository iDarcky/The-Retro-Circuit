import { AWARDS_2026, isOpen, tieName, type AwardsEdition } from './editions';

export interface AwardBadge {
    /** e.g. "Golden D-Pad Awards 2026" */
    edition: string;
    /** e.g. "Best value" or "The Golden D-Pad" */
    award: string;
    /** e.g. "Handheld of the year", or "Shared, a three-way tie" */
    subtitle?: string;
    href: string;
}

const EDITIONS: AwardsEdition[] = [AWARDS_2026];

/** Awards that are jokes at the winner's expense don't go on its page. */
const NOT_A_BADGE = new Set(['flop-of-the-year']);

/**
 * The awards a console won, for a badge on its page. Only the Golden D-Pad and the main awards
 * (the specials are jokes or go to brands). An edition that hasn't opened yet only shows on
 * preview deployments, like the awards page itself.
 */
export function awardBadgesFor(slug: string): AwardBadge[] {
    const preview = process.env.VERCEL_ENV !== 'production';
    const out: AwardBadge[] = [];
    for (const e of EDITIONS) {
        if (!isOpen(e) && !preview) continue;
        for (const a of [e.goldenDPad, ...e.main]) {
            if (NOT_A_BADGE.has(a.id) || !a.winners.some((w) => w.slug === slug)) continue;
            out.push({
                edition: `Golden D-Pad Awards ${e.year}`,
                award: a.name,
                subtitle: a.tie ? `Shared, a ${tieName(a)}` : a.subtitle,
                href: `/awards/${e.year}#${a.id}`,
            });
        }
    }
    return out;
}

/**
 * The awards the homepage points to: the newest live edition, or on preview deployments the newest
 * one being built. Before it opens the strip announces the opening and leads to the countdown
 * (owner, 21 Dec); once open it leads to the winners. Null when there is nothing to show.
 */
export function featuredAwards(): { year: number; href: string; opensAt: string | null } | null {
    const preview = process.env.VERCEL_ENV !== 'production';
    const e = [...EDITIONS].sort((a, b) => b.year - a.year).find((x) => x.live || preview);
    if (!e) return null;
    return { year: e.year, href: `/awards/${e.year}`, opensAt: isOpen(e) ? null : (e.opensAt ?? null) };
}

/** The newest edition whose winners are out, for the links in News & Guides. */
export function openAwards(): AwardsEdition | null {
    return [...EDITIONS].sort((a, b) => b.year - a.year).find((x) => isOpen(x)) ?? null;
}

/** The console pages that carry a badge from this edition, to refresh when it opens. */
export function badgeSlugs(e: AwardsEdition): string[] {
    return [e.goldenDPad, ...e.main].flatMap((a) => (NOT_A_BADGE.has(a.id) ? [] : a.winners.flatMap((w) => (w.slug ? [w.slug] : []))));
}

export { EDITIONS };
