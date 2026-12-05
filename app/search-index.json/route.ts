import { buildSearchIndex } from '../../lib/search/build';

/* The site search's data: published handhelds, brands, guides and curated comparisons.
 * Static like the rest of the public site (revalidated by lib/revalidate-console.ts on a
 * console save), so opening search costs one cached file and typing costs nothing. */
export const dynamic = 'force-static';
export const revalidate = false;

export async function GET() {
    try {
        const index = await buildSearchIndex();
        return Response.json(index);
    } catch (e: any) {
        console.error('[search-index] build failed:', e?.message ?? e);
        // Not cached as a good answer: the client shows "search is not working".
        return Response.json({ error: 'unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }
}
