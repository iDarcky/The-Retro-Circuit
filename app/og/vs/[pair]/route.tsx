import { supabaseAnon } from '../../../../lib/supabase/anon';
import { circuitScore } from '../../../../lib/scoring/circuit-score';
import { INDEXABLE_ARENA_PAIRS } from '../../../../lib/arena/indexable';
import { parseToken, splitVersus } from '../../../../lib/arena/resolve';
import { priceOf } from '../../../../lib/arena/compare-view';
import { unwrapRelation } from '../../../../lib/normalize';
import { renderVsCard, type VsSideCard } from '../../../../lib/og/vs-card';
import { ogFonts, ogPhoto } from '../../../../lib/og/assets';

/* The card a VS link unfurls into: the arcade split with both handhelds.
 *
 * Served at /og/vs/<pair> (and /og/vs/hub for the bare VS page) because Next does not
 * allow an opengraph-image file under the optional catch-all /arena/[[...versus]]. The
 * arena page's generateMetadata points og:image here.
 *
 * Same caching as the page: the hub and the curated pairs are drawn at build time, any
 * other pair is drawn on its first request and then served from the cache, so a card
 * costs one render per pair per deployment, not one per view. The drawing lives in
 * lib/og/vs-card. */

export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export async function generateStaticParams() {
    return [{ pair: 'hub' }, ...Array.from(INDEXABLE_ARENA_PAIRS, (pair) => ({ pair }))];
}

async function side(id: string, variantSlug: string | null): Promise<VsSideCard | null> {
    const { data: c } = await supabaseAnon
        .from('consoles')
        .select('name, image_url, setup_ease_score, community_score, manufacturer:manufacturer(name), variants:console_variants(slug, is_default, image_url, price_launch_usd, emulation_profiles(*))')
        .eq('id', id)
        .maybeSingle();
    if (!c) return null;
    const row = c as any;
    const variants: any[] = row.variants ?? [];
    const v = (variantSlug && variants.find((x) => x.slug === variantSlug)) || variants.find((x) => x.is_default) || variants[0] || {};
    const prof = Array.isArray(v.emulation_profiles) ? v.emulation_profiles[0] : v.emulation_profiles;
    const score = circuitScore(prof, row.setup_ease_score, row.community_score);
    const price = priceOf(v);
    return {
        brand: unwrapRelation<any>(row.manufacturer)?.name ?? '',
        name: row.name,
        priceLabel: price ? `$${price}` : null,
        scoreValue: score ? String(score.score) : null,
        image: await ogPhoto(v.image_url || row.image_url, { width: 340, height: 220 }),
    };
}

export async function GET(_req: Request, { params }: { params: Promise<{ pair: string }> }) {
    const { pair } = await params;
    const fonts = await ogFonts();
    let a: VsSideCard | null = null, b: VsSideCard | null = null;

    try {
        const parts = pair && pair !== 'hub' ? splitVersus(decodeURIComponent(pair)) : null;
        if (parts) {
            const { data } = await supabaseAnon.from('consoles').select('id, slug').eq('status', 'published');
            const bySlug = new Map(((data ?? []) as any[]).map((r) => [r.slug as string, r.id as string]));
            const slugSet = new Set(bySlug.keys());
            const [pa, pb] = parts.map((t) => parseToken(t, slugSet));
            if (pa && pb && bySlug.has(pa.consoleSlug) && bySlug.has(pb.consoleSlug)) {
                [a, b] = await Promise.all([
                    side(bySlug.get(pa.consoleSlug)!, pa.variantSlug ?? null),
                    side(bySlug.get(pb.consoleSlug)!, pb.variantSlug ?? null),
                ]);
                if (!a || !b) a = b = null;
            }
        }
    } catch {
        // The Player 1 / Player 2 card still beats a blank rectangle.
        a = b = null;
    }

    return renderVsCard(a, b, fonts);
}
