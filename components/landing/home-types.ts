import type { PhotoMeta } from '../../lib/images/photo-meta';
import type { Handheld } from '../../lib/players/types';

/* Plain data shapes shared by the homepage's server loader and its client widgets. */

export interface HomeDevice {
    slug: string;
    /** Brand plus model, e.g. "Retroid Pocket 6", unless the name already starts with the brand. */
    label: string;
    image: string | null;
    /** `consoles.device_category`: picks the colour behind the photo. */
    kind: string | null;
    price: number | null;
    screenIn: number | null;
    batteryMah: number | null;
    weightG: number | null;
}

/** The specs the handhelds at the top of the page can be lined up by. */
export const LINEUP_SPECS = [
    { key: 'price', label: 'Price' },
    { key: 'screenIn', label: 'Screen' },
    { key: 'batteryMah', label: 'Battery' },
    { key: 'weightG', label: 'Weight' },
] as const;
export type LineupSpec = (typeof LINEUP_SPECS)[number]['key'];

/** One handheld in the line-up: every spec is known, so it has a place whatever you pick. */
export interface LineupDevice extends Record<LineupSpec, number> {
    slug: string;
    label: string;
    /** Model only, short enough for a narrow column. */
    short: string;
    image: string;
    meta: PhotoMeta | null;
    kind: string | null;
    /** Phones have room for four. */
    phone: boolean;
}

export interface HomePair {
    href: string;
    a: HomeDevice;
    b: HomeDevice;
}

/** One handheld on the example shelf, with a game that was beaten on it. */
export interface ShelfItem {
    handheld: Handheld;
    label: string;
    beat: string;
    /** Phones have room for three and the empty place. */
    phone: boolean;
}

export interface HomeData {
    count: number;
    lineup: LineupDevice[];
    newest: HomeDevice[];
    pairs: HomePair[];
    shelf: ShelfItem[];
    guides: { href: string; title: string }[];
    /** Brands with at least one published handheld, by name. */
    brands: { href: string; name: string }[];
}
