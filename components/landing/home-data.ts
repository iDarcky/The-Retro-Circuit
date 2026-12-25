import { fetchAllConsoles } from '../../app/actions/consoles';
import { fetchLatestConsoles } from '../../app/actions/latest';
import { pairKey } from '../../lib/arena/indexable';
import { BEST_OF_COLLECTIONS } from '../../lib/bestof/collections';
import { photoMeta } from '../../lib/images/photo-meta';
import { fetchHandhelds } from '../../lib/players/handhelds';
import { type ConsoleDetails } from '../../lib/types/domain';
import { LINEUP_SPECS, type HomeData, type HomeDevice, type LineupDevice, type ShelfItem } from './home-types';

/** The handhelds in the line-up at the top of the page: well known, spread over every price, and
 *  with a photo that shows on a dark page. One that loses a spec or its photo drops out. */
const LINEUP: { slug: string; short: string; phone?: boolean }[] = [
    { slug: 'anbernic-rg-35xxsp', short: 'RG35XX SP', phone: true },
    { slug: 'retroid-pocket-classic', short: 'Pocket Classic' },
    { slug: 'sony-playstation-vita-pch-2000', short: 'PS Vita' },
    { slug: 'nintendo-switch', short: 'Switch', phone: true },
    { slug: 'ayn-thor', short: 'Thor', phone: true },
    { slug: 'valve-steam-deck', short: 'Steam Deck', phone: true },
];

/** The matchups of the VS block: the owner's pick leads, then the ones buyers weigh up most. All are
 *  in the sitemap's list (lib/arena/indexable.ts), so these links point at indexed pages. */
const HOME_PAIRS: [string, string][] = [
    ['ayn-thor', 'retroid-pocket-duo'],
    ['retroid-pocket-5', 'retroid-pocket-6'],
    ['anbernic-rg-35xxsp', 'miyoo-flip'],
    ['analogue-pocket', 'ayaneo-pocket-dmg'],
    ['asus-rog-ally', 'valve-steam-deck-oled'],
];

/** The example shelf that hints at profiles: photos with nothing behind them, in five colours and
 *  shapes, each with a game it runs well. One that leaves the catalogue drops off. */
const SHELF: { slug: string; label: string; beat: string; phone?: boolean }[] = [
    { slug: 'miyoo-flip', label: 'Miyoo Flip', beat: 'Metroid Fusion', phone: true },
    { slug: 'nintendo-3ds', label: 'Nintendo 3DS', beat: 'Ocarina of Time', phone: true },
    { slug: 'nintendo-switch-oled', label: 'Switch OLED', beat: 'Hollow Knight', phone: true },
    { slug: 'trimui-brick-hammer', label: 'Brick Hammer', beat: 'Pokémon Emerald' },
    { slug: 'ayn-odin-3', label: 'Ayn Odin 3', beat: 'The Wind Waker' },
];

const num = (v: unknown) => (typeof v === 'number' && v > 0 ? v : null);

const fullName = (brand: string, name: string) =>
    !brand || name.toLowerCase().startsWith(brand.toLowerCase()) ? name : `${brand} ${name}`;

function toHomeDevice(c: ConsoleDetails): HomeDevice {
    const s: any = c.specs || {};
    const price = num(s.price_launch_usd);
    return {
        slug: c.slug,
        label: fullName(c.manufacturer?.name ?? '', c.name),
        image: c.image_url ?? null,
        kind: (c as any).device_category ?? null,
        // No handheld sells for under $20; a smaller number is a data-entry slip.
        price: price && price >= 20 ? Math.round(price) : null,
        screenIn: num(s.screen_size_inch),
        batteryMah: num(s.battery_capacity_mah),
        weightG: num(s.weight_g),
    };
}

/** Everything the homepage draws, from one read of the published catalogue. */
export async function loadHomeData(): Promise<HomeData> {
    const [all, latest] = await Promise.all([fetchAllConsoles(), fetchLatestConsoles(10)]);
    const bySlug = new Map(all.map((c) => [c.slug, toHomeDevice(c)]));

    const lineup = await Promise.all(LINEUP.map(async ({ slug, short, phone = false }) => {
        const d = bySlug.get(slug);
        if (!d?.image || LINEUP_SPECS.some(({ key }) => !d[key])) return null;
        return { ...d, short, phone, meta: await photoMeta(d.image) } as LineupDevice;
    }));

    const ids = new Map(all.map((c) => [c.slug, c.id]));
    const stands = new Map((await fetchHandhelds(SHELF.flatMap(({ slug }) => ids.get(slug) ?? []))).map((h) => [h.slug, h]));

    const brands = new Map<string, string>();
    for (const { manufacturer: m } of all) if (m?.slug) brands.set(m.slug, m.name);

    return {
        count: all.length,
        lineup: lineup.filter((d): d is LineupDevice => d !== null),
        newest: latest.map((c) => bySlug.get(c.slug) ?? toHomeDevice(c)),
        pairs: HOME_PAIRS.filter(([a, b]) => bySlug.has(a) && bySlug.has(b))
            .map(([a, b]) => ({ href: `/arena/${pairKey(a, b)}`, a: bySlug.get(a)!, b: bySlug.get(b)! })),
        shelf: SHELF.flatMap(({ slug, label, beat, phone = false }): ShelfItem[] => {
            const handheld = stands.get(slug);
            return handheld?.photo ? [{ handheld, label, beat, phone }] : [];
        }),
        guides: BEST_OF_COLLECTIONS.map((g) => ({ href: `/best/${g.slug}`, title: g.title })),
        brands: [...brands].map(([slug, name]) => ({ href: `/fabricators/${slug}`, name }))
            .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })),
    };
}
