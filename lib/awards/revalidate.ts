import { revalidatePath } from 'next/cache';
import { EDITIONS, badgeSlugs } from './badges';

/**
 * Everything an awards edition changes on the live site: its own page, the homepage (the gold
 * strip), the winners' console pages (their badges) and the sitemap. Each page is rebuilt on its
 * next visit. Called when an edition opens (app/awards/2026/open) and by the admin "Refresh site"
 * button, which is the fallback if the opening is ever missed.
 */
export function revalidateAwards() {
    for (const e of EDITIONS) {
        revalidatePath(`/awards/${e.year}`);
        for (const slug of badgeSlugs(e)) revalidatePath(`/consoles/${slug}`);
    }
    revalidatePath('/');
    revalidatePath('/sitemap.xml');
}
