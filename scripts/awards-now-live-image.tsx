/* The "now live" picture for posts about the awards (owner, 20 Dec 2026): the awards share card
 * with "are now live." and the page's address in place of the tagline and the facts.
 *
 *   pnpm exec tsx scripts/awards-now-live-image.tsx [out.png]
 */
import { writeFile } from 'node:fs/promises';
import { AWARDS_2026 as E } from '../lib/awards/editions';
import { renderAwardsCard } from '../lib/og/awards-card';
import { ogFonts } from '../lib/og/assets';

async function main() {
    const out = process.argv[2] ?? `awards-${E.year}-now-live.png`;
    const res = renderAwardsCard(
        {
            year: E.year,
            tagline: E.tagline,
            facts: [],
            headline: 'are now live!',
            cta: { lead: 'Go check them at', url: `theretrocircuit.com/awards/${E.year}` },
        },
        await ogFonts(),
    );
    await writeFile(out, Buffer.from(await res.arrayBuffer()));
    console.log(`Wrote ${out}`);
}

main();
