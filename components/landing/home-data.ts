import { fetchAllConsoles } from '../../app/actions/consoles';
import { pairKey } from '../../lib/arena/indexable';
import { BEST_OF_COLLECTIONS, selectForCollection } from '../../lib/bestof/collections';
import { fetchHandhelds } from '../../lib/players/handhelds';
import { type ConsoleDetails } from '../../lib/types/domain';
import smallPhotos from './small-photos.json';
import type { HomeData, HomeItem, Scene, ShelfSet } from './home-types';

/* Every photo on the homepage is shown big on a colour, so only cut-out photos are used (owner,
 * 25 Dec 2026: the small pixel pictures blown up looked "meh"). A handheld that is named here and
 * loses its photo, or no longer fits its shelf, simply drops out. */

const specsOf = (c: ConsoleDetails): any => c.specs || {};
const num = (v: unknown) => (typeof v === 'number' && v > 0 ? v : null);
/** No handheld sells for under $20; a smaller number is a data-entry slip. */
const priceOf = (c: ConsoleDetails) => { const p = num(specsOf(c).price_launch_usd); return p && p >= 20 ? Math.round(p) : null; };
const ON_A_SHELF = 5;

/** The small copy of a photo, if there is one (scripts/shrink-home-photos.py), so phones load less. */
const light = (photo: HomeItem['photo']): HomeItem['photo'] => {
    const small = (smallPhotos as Record<string, string>)[photo.meta?.src ?? photo.url];
    return small ? { url: small, meta: photo.meta && { ...photo.meta, src: undefined } } : photo;
};

/** Pictures that do not work big: pixel art saved large, or the same handheld from several sides. */
const NOT_BIG = new Set(['nintendo-ds', 'retroid-pocket-duo-lite-plus', 'rg47g1', 'batlexp-g350', 'miyoo-mini-plus', 'kinhank-k59', 'one-netbook-onexplayer-3']);

/** The shelves at the top. Tall and wide ones take turns, so a row never looks the same twice. `list`
 *  is where that sort of handheld is listed: a buying guide where one fits, because guides sell best. */
const SHELVES: (Omit<ShelfSet, 'items'> & { slugs: string[]; fits?: (c: ConsoleDetails) => boolean })[] = [
    {
        id: 'mix', label: 'All sorts', tone: 'violet', scene: 'meadow', list: { href: '/consoles', label: 'See all handhelds' },
        slugs: ['analogue-pocket', 'retroid-pocket-6', 'nintendo-3ds', 'ayn-odin-3', 'miyoo-flip'],
    },
    {
        id: 'cheap', label: 'Under $100', tone: 'yellow', scene: 'beach', list: { href: '/best/best-retro-handhelds-under-100', label: 'Under $100 guide' },
        slugs: ['game-console-r36s', 'konkr-pocket-advance', 'miyoo-mini', 'mangmi-air-x', 'mangmi-air-y'],
        fits: (c) => { const p = priceOf(c); return p !== null && p < 100; },
    },
    {
        id: 'originals', label: 'Originals', tone: 'green', scene: 'dots', list: { href: '/consoles?sort=old', label: 'All, oldest first' },
        slugs: ['nintendo-ds-lite', 'nintendo-switch-oled', 'sony-playstation-vita-pch-2000', 'nintendo-dsi-xl', 'sony-psp-2000'],
        fits: (c) => (c as any).device_category === 'legacy',
    },
    {
        id: 'power', label: 'Powerful', tone: 'violet', scene: 'city', list: { href: '/best/best-premium-handhelds', label: 'Premium guide' },
        slugs: ['msi-claw-8-ex-ai-plus', 'ayaneo-pocket-dmg', 'ayn-odin-3', 'one-netbook-onexfly-apex'],
        fits: (c) => ['S', 'A'].includes(specsOf(c).chip?.tier),
    },
];

/** What stands beside each answer of the Finder's first question. */
const ANSWERS: Record<string, string> = {
    nostalgia: 'nintendo-ds-lite',
    completionist: 'ayn-odin-2-mini',
    performance: 'msi-claw-8-ex-ai-plus',
    onthego: 'miyoo-mini',
    gift: 'trimui-brick-hammer',
};

/** The matchups of the VS block. All are in the sitemap's list (lib/arena/indexable.ts), so these
 *  links point at indexed pages. */
const PAIRS: [string, string][] = [
    ['analogue-pocket', 'ayaneo-pocket-dmg'],
    ['retroid-pocket-6', 'ayn-odin-3'],
    ['miyoo-flip', 'miyoo-mini-flip'],
    ['mangmi-air-y', 'trimui-brick-pro'],
];

/** The world behind the photo of each buying guide, in the order of the guides. */
const GUIDE_SCENES: Scene[] = ['beach', 'meadow', 'city', 'clouds', 'dots'];

/** How many brands are named; the rest are one tap away. */
const BRANDS = 12;

/** Names that are too long to stand under a photo, or say too little without the brand. */
const LABELS: Record<string, string> = {
    'analogue-pocket': 'Analogue Pocket',
    'miyoo-flip': 'Miyoo Flip',
    'miyoo-mini': 'Miyoo Mini',
    'sony-playstation-vita-pch-2000': 'PS Vita',
    'sony-psp-2000': 'PSP',
    'msi-claw-8-ex-ai-plus': 'Claw 8',
    'one-netbook-onexfly-apex': 'OneXFly Apex',
    'asus-rog-xbox-ally-x20': 'ROG Xbox Ally',
};

/** Everything the homepage draws, from one read of the published catalogue and its photos. */
export async function loadHomeData(): Promise<HomeData> {
    const [all, handhelds] = await Promise.all([fetchAllConsoles(), fetchHandhelds()]);
    const consoles = new Map(all.map((c) => [c.slug, c]));

    const items = new Map<string, HomeItem>();
    for (const { slug, name, short, photo } of handhelds) {
        const c = consoles.get(slug);
        if (!c || NOT_BIG.has(slug) || photo?.meta?.backdrop !== 'clear' || photo.meta.width < 400) continue;
        const s = specsOf(c);
        items.set(slug, {
            slug, name, photo: light(photo), label: LABELS[slug] ?? short, price: priceOf(c),
            screenIn: num(s.screen_size_inch), batteryMah: num(s.battery_capacity_mah), weightG: num(s.weight_g),
        });
    }
    const pick = (slugs: string[], fits: (c: ConsoleDetails) => boolean = () => true) =>
        slugs.flatMap((slug) => (items.has(slug) && fits(consoles.get(slug)!) ? [items.get(slug)!] : []));

    // The newest ones that are out and fit next to each other. A place is as wide as the photo or the
    // name under it, counted in photo sizes (`Pic`); a narrow one takes about 0.8.
    const today = new Date().toISOString().slice(0, 10);
    const released = (i: HomeItem) => String(specsOf(consoles.get(i.slug)!).release_date ?? '').slice(0, 10);
    const newest: HomeItem[] = [];
    let room = 5.8;
    for (const i of [...items.values()].filter((i) => released(i) && released(i) <= today).sort((a, b) => released(b).localeCompare(released(a)))) {
        const takes = Math.max(Math.sqrt(i.photo.meta!.ratio), i.label.length * 0.063);
        const left = ON_A_SHELF - newest.length - 1;
        if (left < 0) break;
        if (takes + left * 0.8 > room) continue;
        newest.push(i);
        room -= takes;
    }

    const shelves: ShelfSet[] = SHELVES.map(({ slugs, fits, ...s }) => ({ ...s, items: pick(slugs, fits) }));
    shelves.splice(1, 0, { id: 'new', label: 'New', tone: 'cyan', scene: 'clouds', list: { href: '/consoles', label: 'All, newest first' }, items: newest });

    // Each guide shows the highest one on its list that no guide above it shows already.
    const shown = new Set<string>();
    const guides = BEST_OF_COLLECTIONS.map((g, i) => {
        const top = selectForCollection(g, all).map((r) => items.get(r.slug)).find((i) => i && !shown.has(i.slug)) ?? null;
        if (top) shown.add(top.slug);
        return { href: `/best/${g.slug}`, title: g.title, scene: GUIDE_SCENES[i % GUIDE_SCENES.length], item: top };
    });

    const brands = new Map<string, { name: string; has: number }>();
    for (const { manufacturer: m } of all) if (m?.slug) brands.set(m.slug, { name: m.name, has: (brands.get(m.slug)?.has ?? 0) + 1 });

    return {
        count: all.length,
        shelves: shelves.filter((s) => s.items.length > 2),
        answers: Object.fromEntries(Object.entries(ANSWERS).map(([id, slug]) => [id, items.get(slug)])),
        pairs: PAIRS.flatMap(([a, b]) => (items.has(a) && items.has(b) ? [{ href: `/arena/${pairKey(a, b)}`, a: items.get(a)!, b: items.get(b)! }] : [])),
        guides,
        brands: [...brands].sort(([, a], [, b]) => b.has - a.has || a.name.localeCompare(b.name)).slice(0, BRANDS)
            .map(([slug, { name }]) => ({ href: `/fabricators/${slug}`, name })),
        brandCount: brands.size,
    };
}
