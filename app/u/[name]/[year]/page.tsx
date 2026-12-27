import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import StatsView from '../../../../components/player/StatsView';
import MakeYourOwn from '../../../../components/player/MakeYourOwn';
import { fetchHandhelds } from '../../../../lib/players/handhelds';
import { publicPlayer } from '../../../../lib/players/public';
import { playerStats, spanOf, statsLine } from '../../../../lib/players/stats';

/* A player's stats for one year, or "all", for everyone with the link. Static like the profile
 * itself, and made again when the player changes something. */
export const dynamic = 'force-static';
export const revalidate = false;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ name: string; year: string }> };

async function read(params: Props['params']) {
    const { name: raw, year } = await params;
    const name = decodeURIComponent(raw), span = spanOf(year);
    const page = span ? await publicPlayer(name.toLowerCase()) : null;
    if (!page || !span) return null;
    const stats = playerStats(page.games, span);
    return stats.games.length ? { name, span, page, stats } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const got = await read(params);
    if (!got) return { title: 'No stats here | The Retro Circuit', robots: { index: false } };
    const { page: { player }, span, stats } = got;
    const title = `${player.name}, ${span === 'all' ? 'every game' : span} | The Retro Circuit`;
    const description = `${statsLine(stats)}${span === 'all' ? '' : ` in ${span}`}.`;
    const url = `/u/${player.slug}/${span}`;
    return {
        title,
        description,
        robots: { index: false, follow: true },
        alternates: { canonical: url },
        openGraph: { title, description, url, type: 'profile' },
        twitter: { card: 'summary_large_image', title, description },
    };
}

export default async function PublicStats({ params }: Props) {
    const got = await read(params);
    if (!got) notFound();
    const { name, span, page, stats } = got;
    if (name !== page.player.slug) permanentRedirect(`/u/${page.player.slug}/${span}`);
    const ids = stats.devices.flatMap((d) => (d.consoleId ? [d.consoleId] : []));
    return <StatsView player={page.player} games={page.games} span={span} handhelds={await fetchHandhelds(ids)} after={<MakeYourOwn />} />;
}
