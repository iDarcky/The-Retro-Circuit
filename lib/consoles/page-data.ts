/* Everything a console page needs beyond the console row itself, gathered on the server so
 * the browser never downloads the catalogue. Shared by the public page and the admin preview,
 * which must show the same thing. */

import type { ConsoleDetails } from '../types';
import { fetchSuccessor, fetchVaultConsoles } from '../../app/actions/consoles';
import { fetchConsoleImages } from '../../app/actions/images';
import { supabaseAnon } from '../supabase/anon';
import { defaultVariantOf, normalizeConsoleList, unwrapRelation } from '../normalize';
import { getConsoleImage } from '../utils';
import { circuitScore } from '../scoring/circuit-score';
import { CHIP_EMBED, chipOf, tierRank } from '../chips/tier';
import { photoMeta, type PhotoMeta } from '../images/photo-meta';
import { chipName } from './spec-sheet';
import { similarTo } from './similar';
import { playTodayFor, type PlayToday } from './play-today';

export interface Shot { id: string; url: string; alt_text: string | null; meta: PhotoMeta | null }

/** One row of "Similar handhelds". Every figure can be unknown. */
export interface SimilarRow {
    slug: string;
    name: string;
    photo: { url: string; meta: PhotoMeta | null } | null;
    price: number | null;
    screen: number | null;
    chip: string | null;
    /** S to F, or null when the chip has no tier. */
    tier: string | null;
    score: number | null;
}

export interface ConsolePageData {
    shots: Shot[];
    similar: SimilarRow[];
    successor: { name: string; slug: string } | null;
    playToday: PlayToday | null;
}

const fullName = (brand: string | null | undefined, name: string) => (brand && !name.toLowerCase().startsWith(brand.toLowerCase()) ? `${brand} ${name}` : name);

async function similarRows(picks: ReturnType<typeof similarTo>): Promise<SimilarRow[]> {
    if (picks.length === 0) return [];
    // The catalogue query leaves out grades and chips to stay light, so the few handhelds
    // that were picked are read again with them.
    const { data, error } = await supabaseAnon
        .from('consoles')
        .select(`id, slug, setup_ease_score, community_score,
            variants:console_variants(is_default, soc_name, soc_vendor, cpu_model, emulation_profiles(*), ${CHIP_EMBED}),
            photos:console_images(url, sort_order)`)
        .in('slug', picks.map((p) => p.slug));
    if (error) console.error('[console page] similar handhelds:', error.message);
    const more = new Map(normalizeConsoleList(data as any[]).map((c) => [c.slug, c as any]));

    return Promise.all(picks.map(async (p): Promise<SimilarRow> => {
        const c = more.get(p.slug);
        const v: any = defaultVariantOf(c?.variants as any[]) ?? null;
        const photo = [...(c?.photos ?? [])].sort((a: any, b: any) => a.sort_order - b.sort_order)[0]?.url ?? p.image;
        const tier = chipOf(v)?.tier ?? null;
        return {
            slug: p.slug,
            name: fullName(p.brand, p.name),
            photo: photo ? { url: photo, meta: await photoMeta(photo) } : null,
            price: p.price ?? null,
            screen: Number(p.screen) || null,
            chip: v ? chipName(v).name : p.chip ?? null,
            tier: tierRank(tier) === null ? null : tier,
            score: c ? circuitScore(unwrapRelation(v?.emulation_profiles), c.setup_ease_score, c.community_score)?.score ?? null : null,
        };
    }));
}

export async function consolePageData(c: ConsoleDetails): Promise<ConsolePageData> {
    const gone = (c as any).release_status === 'discontinued';
    const [gallery, all, successor] = await Promise.all([
        fetchConsoleImages((c as any).id),
        fetchVaultConsoles(),
        // Only looked up for discontinued devices, which are the only pages that need it.
        gone ? fetchSuccessor((c as any).manufacturer_id, (c as any).id) : Promise.resolve(null),
    ]);

    // Real photos when there are any; otherwise the pixel-art cover as a single image.
    const cover = getConsoleImage({ console: c, variant: defaultVariantOf(c.variants) });
    const files = gallery.length
        ? gallery.map((g) => ({ id: String(g.id), url: g.url, alt_text: g.alt_text ?? null }))
        : cover ? [{ id: 'cover', url: cover, alt_text: null }] : [];

    const [shots, similar] = await Promise.all([
        Promise.all(files.map(async (f) => ({ ...f, meta: await photoMeta(f.url) }))),
        similarRows(similarTo(c, all)),
    ]);
    return { shots, similar, successor, playToday: gone ? playTodayFor(c.slug, all) : null };
}
