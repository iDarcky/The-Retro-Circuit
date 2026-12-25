import { fetchAllConsoles } from '../../../app/actions/consoles';
import { fetchHandhelds } from '../../../lib/players/handhelds';
import type { Handheld } from '../../../lib/players/types';

/* Throwaway: three openings for the homepage, to pick one from. Never merged to main. */

export interface Item extends Handheld { brand: string; kind: string; price: number | null; screen: number | null; chip: string | null; label: string }

const SETS: { id: string; label: string; tone: string; slugs: string[] }[] = [
    { id: 'mix', label: 'All sorts', tone: 'violet', slugs: ['analogue-pocket', 'retroid-pocket-6', 'nintendo-3ds', 'ayn-odin-3', 'miyoo-flip'] },
    { id: 'new', label: 'New', tone: 'cyan', slugs: ['trimui-brick-hammer', 'air-x-pro', 'rg-dds', 'asus-rog-xbox-ally-x20', 'retroid-pocket-duo-lite-plus'] },
    { id: 'cheap', label: 'Under $100', tone: 'yellow', slugs: ['game-console-r36s', 'konkr-pocket-advance', 'miyoo-mini', 'mangmi-air-x', 'mangmi-air-y'] },
    { id: 'classic', label: 'Originals', tone: 'green', slugs: ['nintendo-ds-lite', 'nintendo-switch-oled', 'sony-playstation-vita-pch-2000', 'nintendo-dsi-xl', 'sony-psp-2000'] },
    { id: 'power', label: 'Powerful', tone: 'blue', slugs: ['msi-claw-8-ex-ai-plus', 'ayaneo-pocket-dmg', 'ayn-odin-3', 'one-netbook-onexfly-apex'] },
];
const STARS = ['retroid-pocket-6', 'nintendo-3ds', 'analogue-pocket', 'msi-claw-8-ex-ai-plus', 'ayn-odin-3', 'nintendo-switch-oled', 'trimui-brick-hammer'];
const KIND_PICKS: Record<string, string[]> = {
    emulation: ['miyoo-flip', 'retroid-pocket-6', 'trimui-brick-hammer'],
    legacy: ['nintendo-ds-lite', 'sony-playstation-vita-pch-2000', 'nintendo-3ds'],
    pc_gaming: ['msi-claw-8-ex-ai-plus', 'gpd-win-max-3'],
    fpga: ['analogue-pocket'],
};
const SHORT: Record<string, string> = { 'retroid-pocket-duo-lite-plus': 'Duo Lite Plus', 'analogue-pocket': 'Analogue Pocket', 'miyoo-flip': 'Miyoo Flip', 'miyoo-mini': 'Miyoo Mini', 'game-console-r36s': 'R36S', 'sony-playstation-vita-pch-2000': 'PS Vita', 'sony-psp-2000': 'PSP', 'msi-claw-8-ex-ai-plus': 'Claw 8', 'asus-rog-xbox-ally-x20': 'ROG Xbox Ally', 'one-netbook-onexfly-apex': 'OneXFly Apex' };

export async function loadIdeas() {
    const [all, hh] = await Promise.all([fetchAllConsoles(), fetchHandhelds()]);
    const photo = new Map(hh.map((h) => [h.slug, h]));
    const by = new Map(all.map((c: any): [string, Item] => {
        const s = c.specs ?? {}, h = photo.get(c.slug)!;
        return [c.slug, { ...h, brand: c.manufacturer?.name ?? '', kind: c.device_category, price: s.price_launch_usd >= 20 ? Math.round(s.price_launch_usd) : null, screen: s.screen_size_inch || null, chip: s.soc_name || null, label: SHORT[c.slug] ?? h?.short ?? c.name }];
    }));
    const pick = (slugs: string[]) => slugs.flatMap((s) => (by.get(s)?.photo ? [by.get(s)!] : []));
    const count: Record<string, number> = {};
    for (const c of all as any[]) count[c.device_category] = (count[c.device_category] ?? 0) + 1;
    return {
        total: all.length, count,
        sets: SETS.map(({ slugs, ...s }) => ({ ...s, items: pick(slugs) })),
        stars: pick(STARS),
        kinds: Object.fromEntries(Object.entries(KIND_PICKS).map(([k, v]) => [k, pick(v)])) as Record<string, Item[]>,
        vs: pick(['analogue-pocket', 'ayaneo-pocket-dmg']),
        newest: [...(all as any[])].sort((a, b) => (b.specs?.release_date ?? '').localeCompare(a.specs?.release_date ?? '')).map((c) => by.get(c.slug)!).filter((i) => i?.photo?.meta?.backdrop === 'clear' && i.photo.meta.width > 300).slice(0, 10),
    };
}
export type Ideas = Awaited<ReturnType<typeof loadIdeas>>;
