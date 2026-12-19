import { AWARDS_2026 as E } from '../../../lib/awards/editions';
import { renderAwardsCard, OG_SIZE } from '../../../lib/og/awards-card';
import { ogFonts } from '../../../lib/og/assets';

/* The card a link to the awards page unfurls into. It names no winner, so sharing the link
 * doesn't spoil the reveal. Prerendered with the page. */

export const dynamic = 'force-static';

export const alt = `The Retro Circuit's Golden D-Pad Awards ${E.year}`;
export const size = OG_SIZE;
export const contentType = 'image/png';

export default async function Image() {
    return renderAwardsCard(
        {
            year: E.year,
            tagline: E.tagline,
            facts: [`${E.main.length} awards`, `${E.specials.length} specials`, '1 handheld of the year'],
        },
        await ogFonts(),
    );
}
