import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AWARDS_2026 as E } from '../../../../lib/awards/editions';
import { AwardsCountdown } from '../../../../components/awards/AwardsCountdown';

/* Preview links only: the countdown the live site shows at /awards/2026 until the awards open.
 * Previews show the whole awards page there instead, so this is where to look at the countdown. */

export const revalidate = false;
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AwardsCountdownPreview() {
    if (process.env.VERCEL_ENV === 'production' || !E.opensAt) notFound();
    return <AwardsCountdown edition={E} />;
}
