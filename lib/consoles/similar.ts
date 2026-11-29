import type { ConsoleDetails } from '../types';
import type { CardDevice } from '../../components/browse-v2/DeviceCard';

/* "Similar handhelds" on the console page, worked out on the server.
 *
 * Only devices of the same kind are candidates: an Android emulation handheld is
 * compared with other emulation handhelds, never with a Sony PSP (legacy) or a Steam
 * Deck (PC). Within that, ranking favours the same shape, a close price and a close
 * release year, so a 2026 device is not paired with one from 2019. */

const priceOf = (s: any): number | null => {
    const p = Number(s?.price_launch_usd || s?.price_avg_usd) || null;
    return p && p >= 20 ? Math.round(p) : null;
};
const yearOf = (s: any): number | null => (s?.release_date ? Number(String(s.release_date).slice(0, 4)) || null : null);

export function toCard(c: ConsoleDetails): CardDevice {
    const s: any = c.specs || {};
    return {
        slug: c.slug,
        name: c.name,
        brand: c.manufacturer?.name ?? null,
        image: c.image_url ?? null,
        shape: c.form_factor ?? null,
        price: priceOf(s),
        chip: s.soc_name ?? null,
        screen: s.screen_size_inch ?? null,
        os: s.os_family ?? null,
        year: s.release_date ? String(s.release_date).slice(0, 4) : null,
    };
}

export function similarTo(c: ConsoleDetails, all: ConsoleDetails[], n = 4): CardDevice[] {
    const kind = (c as any).device_category ?? null;
    const price = priceOf(c.specs);
    const year = yearOf(c.specs);
    const others = all.filter((o) => o.slug && o.slug !== c.slug);
    const sameKind = others.filter((o) => ((o as any).device_category ?? null) === kind);
    const pool = sameKind.length >= n ? sameKind : others;

    return pool
        .map((o) => {
            const p = priceOf(o.specs);
            const y = yearOf(o.specs);
            const shape = o.form_factor && o.form_factor === c.form_factor ? 0 : 1;
            const gap = price && p ? Math.abs(p - price) / price : 1;
            const age = year && y ? Math.min(Math.abs(y - year), 6) / 3 : 1;
            return { o, rank: shape * 1.5 + gap + age };
        })
        .sort((a, b) => a.rank - b.rank)
        .slice(0, n)
        .map(({ o }) => toCard(o));
}
