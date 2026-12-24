/* The site search index: everything the search box can find, in one small JSON file.
 *
 * It is built on the server from published data only (app/search-index.json/route.ts),
 * cached like every other public page (revalidated when a console is saved), and
 * fetched once when someone opens search. All matching then happens in the browser, so
 * typing costs no server or database work. */

/** Emulation systems the search understands, keyed as on `emulation_profiles`. */
export type SystemKey =
    | 'ps1' | 'n64' | 'dreamcast' | 'saturn' | 'nds' | 'psp' | 'x3ds' | 'vita'
    | 'ps2' | 'gamecube' | 'wii' | 'wiiu' | 'switch' | 'ps3'
    | 'gb' | 'gbc' | 'gba' | 'nes' | 'snes' | 'genesis';

export interface SearchConsole {
    slug: string;
    /** Name as stored, e.g. "Pocket 6". */
    name: string;
    brand: string;
    brandSlug: string;
    image: string | null;
    /** What kind of handheld (device_category); picks the colour behind its photo. */
    kind: string | null;
    /** Horizontal / Vertical / Clamshell, as stored. */
    shape: string | null;
    /** Cheapest launch price in USD, rounded. */
    price: number | null;
    configs: number;
    chips: string[];
    screen: number | null;
    /** OS family of the configurations, e.g. "Android" or "Linux". */
    os: string | null;
    models: string[];
    /** Best grade across configurations, 0 Unplayable .. 4 Perfect. Missing = unknown. */
    emu: Partial<Record<SystemKey, number>>;
    /** Earlier = more popular. Only set for the hand-picked popular list. */
    popular?: number;
}

export interface SearchBrand {
    slug: string;
    name: string;
    image: string | null;
    count: number;
}

export interface SearchGuide {
    href: string;
    title: string;
    /** Extra words that should find it, e.g. "ps2 playstation 2". */
    keywords: string;
    kind: 'best' | 'article';
    /** One or two sentences for the preview. */
    blurb: string;
    image: string | null;
    /** What a plain-words search should match it on (best-of lists only). */
    system?: SystemKey;
    maxPrice?: number;
    shape?: string;
}

export interface SearchIndex {
    consoles: SearchConsole[];
    brands: SearchBrand[];
    guides: SearchGuide[];
    /** Curated comparisons, as console slug pairs. */
    pairs: [string, string][];
}

export const GRADE_LABELS = ['Unplayable', 'Struggles', 'Playable', 'Great', 'Perfect'] as const;
