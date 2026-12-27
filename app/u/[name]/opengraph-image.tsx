import { OG_SIZE } from '../../../lib/og/frame';
import { playerCard } from '../../../lib/og/player-card';
import { handheldIds, publicPlayer } from '../../../lib/players/public';

/* The picture a shared profile link shows. A private profile gets the same picture without a name
 * or counts. Static, refreshed with the page. */

export const dynamic = 'force-static';
export const revalidate = false;
export const generateStaticParams = () => [];
export const alt = 'A player profile on The Retro Circuit';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ name: string }> }) {
    const page = await publicPlayer(decodeURIComponent((await params).name).toLowerCase());
    const n = page?.games.length ?? 0;
    const got = page?.games.reduce((s, g) => s + (g.achievements_got ?? 0), 0) ?? 0;
    return playerCard({
        kind: page?.player.mascot ?? 'emulation',
        name: page?.player.name ?? 'Player profiles',
        line: !page ? 'The games you beat, and what you beat them on'
            : `${n} ${n === 1 ? 'game' : 'games'} beaten${got ? `, ${got.toLocaleString('en-US')} achievements` : ''}`,
        ids: page ? handheldIds(page) : [],
    });
}
