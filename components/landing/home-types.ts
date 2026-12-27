import type { Handheld } from '../../lib/players/types';

/* Plain data shapes shared by the homepage's server loader and its client widgets. */

/** A handheld with a real photo that has nothing behind it, so it can stand on a colour. */
export interface HomeItem {
    slug: string;
    /** Brand plus model: "Retroid Pocket 6". */
    name: string;
    /** Short enough to stand under a photo. */
    label: string;
    photo: NonNullable<Handheld['photo']>;
    price: number | null;
    screenIn: number | null;
    batteryMah: number | null;
    weightG: number | null;
}

/** The pixel drawings in public/home; home.css sets each one's sky. */
export type Scene = 'meadow' | 'clouds' | 'beach' | 'dots' | 'city';

/** One shelf: what its button says, the world and colour behind it, where the matching list is, and
 *  what stands on it. */
export interface ShelfSet { id: string; label: string; tone: string; scene: Scene; list: { href: string; label: string }; items: HomeItem[] }

export interface HomePair { href: string; a: HomeItem; b: HomeItem }

export interface HomeGuide { href: string; title: string; scene: Scene; item: HomeItem | null }

export interface HomeData {
    count: number;
    shelves: ShelfSet[];
    /** The photo beside each answer of the Finder's first question, by answer. */
    answers: Record<string, HomeItem | undefined>;
    pairs: HomePair[];
    guides: HomeGuide[];
    /** The brands with the most published handhelds, and how many brands there are. */
    brands: { href: string; name: string }[];
    brandCount: number;
}
