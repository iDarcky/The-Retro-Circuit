import { revalidatePath } from 'next/cache';
import { EDITIONS, badgeSlugs } from './badges';

/**
 * Everything an awards edition changes on the live site: its own page, the editions page (/awards),
 * the homepage (the gold strip), News & Guides (its link), the winners' console pages (their
 * badges) and the sitemap. Each page is rebuilt on its next visit. Called when an edition opens
 * (app/awards/2026/open) and by the admin "Refresh site" button, which is the fallback if the
 * opening is ever missed. Articles link to the awards too, but only pick up a new edition on the
 * next deploy.
 */
export function revalidateAwards() {
    for (const e of EDITIONS) {
        revalidatePath(`/awards/${e.year}`);
        for (const slug of badgeSlugs(e)) revalidatePath(`/consoles/${slug}`);
    }
    // The editions page names each year's Golden D-Pad once it's out.
    revalidatePath('/awards');
    revalidatePath('/');
    revalidatePath('/news');
    revalidatePath('/sitemap.xml');
}
