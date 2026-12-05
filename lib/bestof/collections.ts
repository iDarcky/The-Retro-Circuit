import { ConsoleDetails } from '../types';
import { toRankItem, byScoreThenPrice, type RankItem } from './rank';

/**
 * "Best Of" landing pages.
 *
 * These are the pages that actually rank on Google and drive affiliate clicks — the site
 * previously had no editorial/collection content at all. Each collection is defined as a
 * filter + ranking over live DB data, so pages stay correct as the catalogue grows
 * (no hand-maintained device lists).
 */

export interface BestOfCollection {
    slug: string;
    /** H1 / page title. */
    title: string;
    /** Meta description + intro copy. */
    description: string;
    /** Short label used in listings. */
    shortLabel: string;
    /** The page title split for the gradient: [plain part, coloured part]. */
    h1: [string, string];
    /** When the page is about one system: its emulation column and short name. */
    system?: { key: string; label: string };
    /** Keep only devices matching this. Ranking is by Circuit Score (lib/bestof/rank). */
    filter: (c: ConsoleDetails) => boolean;
}

const specs = (c: ConsoleDetails): any => (c as any).specs || {};
const price = (c: ConsoleDetails): number | null => {
    const p = specs(c).price_launch_usd;
    return typeof p === 'number' && p > 0 ? p : null;
};

/** Emulation ratings that count as "this system actually runs". */
const PASS_STATES = ['Playable', 'Great', 'Perfect'];
const STATE_RANK: Record<string, number> = { Perfect: 4, Great: 3, Playable: 2, Struggles: 1, Unplayable: 0 };

const emuState = (c: ConsoleDetails, key: string): string | null => {
    const variants = (c as any).variants || [];
    // Use the best rating across variants — the console "can" do it if any variant can.
    let best: string | null = null;
    for (const v of variants) {
        const profile = v.emulation_profile || v.emulation_profiles;
        const state = profile?.[key];
        if (!state) continue;
        if (best === null || (STATE_RANK[state] ?? -1) > (STATE_RANK[best] ?? -1)) best = state;
    }
    return best;
};

const runsSystem = (c: ConsoleDetails, key: string): boolean => {
    const s = emuState(c, key);
    return s !== null && PASS_STATES.includes(s);
};

const underPrice = (max: number) => (c: ConsoleDetails): boolean => {
    const p = price(c);
    return p !== null && p <= max;
};

export const BEST_OF_COLLECTIONS: BestOfCollection[] = [
    {
        slug: 'best-retro-handhelds-under-100',
        title: 'Best retro handhelds under $100',
        h1: ['Best handhelds', 'under $100'],
        shortLabel: 'Under $100',
        description:
            'The best retro handhelds you can buy for under $100, ranked by Circuit Score from real emulation results.',
        filter: underPrice(100),
    },
    {
        slug: 'best-retro-handhelds-under-200',
        title: 'Best retro handhelds under $200',
        h1: ['Best handhelds', 'under $200'],
        shortLabel: 'Under $200',
        description:
            'The best retro handhelds under $200, the sweet spot for PS1, PSP and DS. Ranked by Circuit Score from real emulation results.',
        filter: underPrice(200),
    },
    {
        slug: 'best-handhelds-for-ps2-emulation',
        title: 'Best handhelds for PS2 emulation',
        h1: ['Best handhelds for', 'PS2 games'],
        shortLabel: 'PS2 emulation',
        system: { key: 'ps2_state', label: 'PS2' },
        description:
            'Every handheld that plays PS2 games Playable or better, ranked by Circuit Score. The list updates when a device is added or a price changes.',
        filter: (c) => runsSystem(c, 'ps2_state'),
    },
    {
        slug: 'best-handhelds-for-gamecube-emulation',
        title: 'Best handhelds for GameCube emulation',
        h1: ['Best handhelds for', 'GameCube games'],
        shortLabel: 'GameCube emulation',
        system: { key: 'gamecube_state', label: 'GameCube' },
        description:
            'Every handheld that plays GameCube games Playable or better, ranked by Circuit Score from real emulation results.',
        filter: (c) => runsSystem(c, 'gamecube_state'),
    },
    {
        slug: 'best-handhelds-for-psp-emulation',
        title: 'Best handhelds for PSP emulation',
        h1: ['Best handhelds for', 'PSP games'],
        shortLabel: 'PSP emulation',
        system: { key: 'psp_state', label: 'PSP' },
        description:
            'Every handheld that plays PSP games Playable or better, from budget picks to premium devices, ranked by Circuit Score.',
        filter: (c) => runsSystem(c, 'psp_state'),
    },
    {
        slug: 'best-clamshell-handhelds',
        title: 'Best clamshell retro handhelds',
        h1: ['Best', 'clamshell handhelds'],
        shortLabel: 'Clamshell',
        description:
            'Clamshells fold shut to protect the screen, so they are the most pocketable kind. The best ones, ranked by Circuit Score.',
        filter: (c) => (c.form_factor || '').toLowerCase() === 'clamshell',
    },
    {
        slug: 'best-vertical-handhelds',
        title: 'Best vertical retro handhelds',
        h1: ['Best', 'vertical handhelds'],
        shortLabel: 'Vertical',
        description:
            'Vertical handhelds follow the classic Game Boy shape and suit 2D libraries. The strongest picks, ranked by Circuit Score.',
        filter: (c) => (c.form_factor || '').toLowerCase() === 'vertical',
    },
    {
        slug: 'best-premium-handhelds',
        title: 'Best premium retro handhelds',
        h1: ['Best', 'premium handhelds'],
        shortLabel: 'Premium',
        description:
            'Handhelds from $250 up, for when budget is not the limit. Ranked by Circuit Score, so the ones that run the hardest systems lead.',
        filter: (c) => {
            const p = price(c);
            return p !== null && p >= 250;
        },
    },
];

export function getCollection(slug: string): BestOfCollection | undefined {
    return BEST_OF_COLLECTIONS.find((c) => c.slug === slug);
}

/** Buying guides list what you can buy new today: no discontinued devices and no
 *  original hardware (Game Boy and friends), which have their own pages. */
const buyableToday = (c: ConsoleDetails): boolean =>
    c.release_status !== 'discontinued' && c.device_category !== 'legacy';

/** Apply a collection to the catalogue: filter, then rank by Circuit Score with price breaking near-ties. */
export function selectForCollection(
    collection: BestOfCollection,
    consoles: ConsoleDetails[],
    limit = 10
): RankItem[] {
    return consoles
        .filter(buyableToday)
        .filter(collection.filter)
        .map((c) => toRankItem(c, collection.system?.key))
        .sort(byScoreThenPrice)
        .slice(0, limit);
}
