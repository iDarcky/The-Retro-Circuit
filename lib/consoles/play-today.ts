import type { ConsoleDetails } from '../types';
import { pickBuyTarget } from '../affiliate';
import { pairKey } from '../arena/indexable';
import { getConsoleImage } from '../utils';

/* "Play these games today" on Classic console pages.
 *
 * A discontinued console has no Buy button, so its page used to end in a dead end, or in
 * a "Current model" box pointing at the brand's newest device (a Game Boy pointed at the
 * Switch 2). Here the owner picks one modern handheld per classic that plays its games,
 * by hand. Edit this list to change a pick: classic slug -> modern slug + a short reason.
 * A pick that is not published is skipped and the page falls back to "Current model". */
export const PLAY_TODAY: Record<string, { slug: string; why: string }> = {
    // Game Boy family
    'nintendo-game-boy': { slug: 'retroid-pocket-classic', why: 'Game Boy shape, big AMOLED screen' },
    'nintendo-game-boy-pocket': { slug: 'trimui-smart-brick', why: 'Small, solid and vertical' },
    'nintendo-game-boy-color': { slug: 'analogue-pocket', why: 'Plays your Game Boy Color cartridges' },
    'nintendo-game-boy-advance': { slug: 'konkr-pocket-advance', why: 'The wide GBA shape, made new' },
    'nintendo-game-boy-advance-sp': { slug: 'anbernic-rg-sp', why: 'Folds like an SP, 3:2 screen for GBA' },
    'nintendo-game-boy-micro': { slug: 'ayaneo-pocket-micro-classic', why: 'Tiny, premium, perfect GBA screen' },
    // DS family
    'nintendo-ds': { slug: 'rg-ds-plus', why: 'Two screens and a stylus, for DS games' },
    'nintendo-ds-lite': { slug: 'rg-ds-plus', why: 'Two screens and a stylus, for DS games' },
    'nintendo-dsi': { slug: 'rg-ds-plus', why: 'Two screens and a stylus, for DS games' },
    'nintendo-dsi-xl': { slug: 'rg-ds-plus', why: 'Two screens and a stylus, for DS games' },
    // 3DS family
    'nintendo-2ds': { slug: 'ayn-thor', why: 'Two screens, plays 3DS games' },
    'nintendo-3ds': { slug: 'ayn-thor', why: 'Two screens, plays 3DS games' },
    'nintendo-3ds-xl': { slug: 'ayn-thor', why: 'Two screens, plays 3DS games' },
    'nintendo-new-3ds': { slug: 'ayn-thor', why: 'Two screens, plays 3DS games' },
    'nintendo-new-3ds-xl': { slug: 'ayn-thor', why: 'Two screens, plays 3DS games' },
    'nintendo-new-2ds-xl': { slug: 'ayn-thor', why: 'Two screens, plays 3DS games' },
    // PSP
    'sony-psp-1000': { slug: 'retroid-pocket-6', why: 'Wide screen, runs PSP games perfectly' },
    'sony-psp-2000': { slug: 'retroid-pocket-6', why: 'Wide screen, runs PSP games perfectly' },
    'sony-psp-3000': { slug: 'retroid-pocket-6', why: 'Wide screen, runs PSP games perfectly' },
    'sony-psp-street': { slug: 'retroid-pocket-6', why: 'Wide screen, runs PSP games perfectly' },
    'sony-psp-go-psp-n1000': { slug: 'retroid-pocket-flip-2', why: 'Pocketable and folds, runs PSP games' },
    // PS Vita
    'sony-playstation-vita-pch-1000': { slug: 'anbernic-rg-vita-pro', why: 'Built in the shape of a Vita' },
    'sony-playstation-vita-pch-2000': { slug: 'anbernic-rg-vita-pro', why: 'Built in the shape of a Vita' },
    // Other
    'sony-ericsson-xperia-play': { slug: 'retroid-pocket-flip-2', why: 'Android gaming that folds away' },
};

export interface PlayToday {
    slug: string;
    name: string;
    brand: string | null;
    image: string | null;
    price: number | null;
    why: string;
    buy: { url: string; vendor: string; direct: boolean } | null;
    compareUrl: string;
}

/** The pick for one classic, built from the published catalogue the page already loads. */
export function playTodayFor(classicSlug: string, all: ConsoleDetails[]): PlayToday | null {
    const entry = PLAY_TODAY[classicSlug];
    if (!entry) return null;
    const pick: any = all.find((c) => c.slug === entry.slug);
    if (!pick) return null;
    // normalizeConsoleList puts the default variant on `specs`.
    const v: any = pick.specs ?? pick.variants?.[0] ?? {};
    const brand = pick.manufacturer?.name ?? null;
    const target = pickBuyTarget({ asin: v.amazon_asin, name: pick.name, manufacturer: brand, links: pick.links });
    const price = Number(v.price_launch_usd) || null;
    return {
        slug: pick.slug,
        name: pick.name,
        brand,
        image: getConsoleImage({ console: pick, variant: v }) ?? null,
        price: price && price >= 20 ? Math.round(price) : null,
        why: entry.why,
        buy: target ? { url: target.url, vendor: target.vendor, direct: target.confidence === 'direct' } : null,
        compareUrl: `/arena/${pairKey(classicSlug, pick.slug)}`,
    };
}
