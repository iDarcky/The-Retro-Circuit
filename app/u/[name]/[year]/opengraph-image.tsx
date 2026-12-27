import { OG_SIZE } from '../../../../lib/og/frame';
import { playerCard } from '../../../../lib/og/player-card';
import { publicPlayer } from '../../../../lib/players/public';
import { playerStats, spanOf, statsLine } from '../../../../lib/players/stats';

/* The picture a shared stats link shows. Static, refreshed with the page. */

export const dynamic = 'force-static';
export const revalidate = false;
export const generateStaticParams = () => [];
export const alt = 'A player’s year in games on The Retro Circuit';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ name: string; year: string }> }) {
    const { name, year } = await params;
    const span = spanOf(year);
    const page = span ? await publicPlayer(decodeURIComponent(name).toLowerCase()) : null;
    const stats = page && span ? playerStats(page.games, span) : null;
    if (!page || !stats?.games.length) return playerCard({ kind: 'emulation', name: 'Player profiles', line: 'The games you beat, and what you beat them on', ids: [] });
    return playerCard({
        kind: page.player.mascot,
        name: page.player.name,
        line: `${statsLine(stats)}${span === 'all' ? '' : ` in ${span}`}`,
        ids: stats.devices.flatMap((d) => (d.consoleId ? [d.consoleId] : [])),
    });
}
