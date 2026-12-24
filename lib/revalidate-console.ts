import { revalidatePath } from 'next/cache';
import { submitToIndexNow } from './indexnow';
import { siteConfig } from '../config/site';


import { INDEXABLE_ARENA_SIDES, pairKey } from './arena/indexable';
import { revalidateAwards } from './awards/revalidate';

/*
 * What a save refreshes (2026-12-09).
 *
 * Every refreshed page is rebuilt on its next visit, and that rebuild is billed as Fluid
 * CPU. The admin autosaves about a second after each change, and each save used to mark
 * the homepage, /consoles, the brand pages, every Best page, every filter page and every
 * VS page stale. Bots then rebuilt hundreds of pages after each edit.
 *
 * Now:
 * - A save on a draft refreshes nothing public (nobody can see drafts).
 * - A save on a published console refreshes its own page, its share card and the curated
 *   VS pages it is in (revalidateConsolePage).
 * - The lists (home, /consoles, brands, Best, filters, every VS page, search, sitemap)
 *   refresh when the owner clicks "Refresh site" in the admin after a batch of edits,
 *   and on their own on publish, unpublish, slug change and delete
 *   (revalidateSiteLists / revalidateConsoleSurfaces).
 */

/** The console's own page, its share card, and the curated VS pages (and their cards)
 *  it appears in. Does nothing unless the console is published. */
export function revalidateConsolePage(slug?: string | null, status?: string | null) {
    if (!slug || status !== 'published') return;

    revalidatePath(`/consoles/${slug}`);
    revalidatePath(`/consoles/${slug}/opengraph-image`);
    for (const [a, b] of INDEXABLE_ARENA_SIDES) {
        if (a !== slug && b !== slug) continue;
        const key = pairKey(a, b);
        revalidatePath(`/arena/${key}`);
        revalidatePath(`/og/vs/${key}`);
    }
}

/**
 * Every list and collection built from the whole catalogue, plus search and the sitemap.
 * Called by the admin "Refresh site" button and by publish/unpublish/delete.
 *
 * Collections are addressed by route pattern: one call marks every instance stale and
 * each rebuilds lazily on its next request.
 */
export function revalidateSiteLists() {
    revalidatePath('/');
    revalidatePath('/consoles');
    // The site search's data file, so a renamed or newly published console is findable.
    revalidatePath('/search-index.json');
    // The handhelds a player can put on their shelf.
    revalidatePath('/handhelds.json');
    revalidatePath('/fabricators');
    revalidatePath('/fabricators/[slug]', 'page');
    revalidatePath('/best/[slug]', 'page');
    // One pattern per facet: these are static segments, because a second dynamic
    // segment beside [slug] is a Next routing error.
    revalidatePath('/consoles/chip/[value]', 'page');
    revalidatePath('/consoles/os/[value]', 'page');
    revalidatePath('/consoles/vendor/[value]', 'page');
    revalidatePath('/arena/[[...versus]]', 'page');
    // The Finder's intro and News & Guides show the handheld count and the rankings.
    revalidatePath('/finder');
    revalidatePath('/news');
    revalidatePath('/sitemap.xml');
    // The awards page and the winners' badges: the fallback if an edition's opening was missed.
    revalidateAwards();
}

/**
 * The console's page plus every list. For changes that alter which URLs exist or where a
 * console is listed: publish, unpublish, slug change, delete.
 *
 * `/sitemap.xml` matters most: it is how Google discovers the URL at all. IndexNow
 * only reaches Bing/Yandex, so without this a publish never reaches Google until the
 * next deploy.
 */
export async function revalidateConsoleSurfaces(slug?: string | null, manufacturerSlug?: string | null) {
    if (!slug) return;

    // Called on unpublish too, so the page is refreshed (to its 404) whatever the status.
    revalidateConsolePage(slug, 'published');
    revalidateSiteLists();

    const base = siteConfig.url;
    const urls = [`${base}/consoles/${slug}`, `${base}/consoles`, `${base}/sitemap.xml`];
    if (manufacturerSlug) urls.push(`${base}/fabricators/${manufacturerSlug}`);
    await submitToIndexNow(urls);
}
