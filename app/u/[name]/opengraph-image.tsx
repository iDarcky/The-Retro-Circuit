import { ImageResponse } from 'next/og';
import { mascotSvg } from '../../../components/console-v2/Mascot';
import { BrandMark, OG_SIZE } from '../../../lib/og/frame';
import { ogFonts, ogShelfPhoto, type OgImage } from '../../../lib/og/assets';
import { fetchHandhelds } from '../../../lib/players/handhelds';
import { handheldIds, publicPlayer } from '../../../lib/players/public';

/* The picture a shared profile link shows: name, counts and up to three handhelds on the ledge.
 * A private profile gets the same picture without any of that. Static, refreshed with the page. */

export const dynamic = 'force-static';
export const revalidate = false;
export const generateStaticParams = () => [];
export const alt = 'A player profile on The Retro Circuit';
export const size = OG_SIZE;
export const contentType = 'image/png';

const INK = '#17131f';
const uri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

export default async function Image({ params }: { params: Promise<{ name: string }> }) {
    const page = await publicPlayer(decodeURIComponent((await params).name).toLowerCase());
    const mascot = mascotSvg(page?.player.mascot ?? 'emulation');
    let photos: OgImage[] = [];
    if (page) {
        const ids = handheldIds(page).slice(0, 3);
        const found = new Map((await fetchHandhelds(ids)).map((h) => [h.id, h]));
        photos = (await Promise.all(ids.map((id) => ogShelfPhoto(found.get(id)?.photo ?? null, { width: 320, height: 200 })))).filter((p): p is OgImage => !!p);
    }
    const name = page?.player.name ?? 'Player profiles';
    const n = page?.games.length ?? 0;
    const got = page?.games.reduce((s, g) => s + (g.achievements_got ?? 0), 0) ?? 0;
    const line = !page ? 'The games you beat, and what you beat them on'
        : `${n} ${n === 1 ? 'game' : 'games'} beaten${got ? `, ${got.toLocaleString('en-US')} achievements` : ''}`;

    return new ImageResponse((
        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#cfc9ee', color: INK, fontFamily: 'Geist', padding: '54px 60px 0' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img alt="" src={uri(mascot.svg)} width={mascot.width * 7} height={mascot.height * 7} />
                    <div style={{ display: 'flex', flexDirection: 'column', marginLeft: 28 }}>
                        <div style={{ display: 'flex', fontSize: name.length > 12 ? 60 : 92, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>{name}</div>
                        <div style={{ display: 'flex', marginTop: 10, fontSize: 32, lineHeight: 1.2 }}>{line}</div>
                    </div>
                </div>
                <BrandMark accent="#6d3fe0" color={INK} size={16} />
            </div>
            <div style={{ display: 'flex', flex: 1, alignItems: 'flex-end', justifyContent: 'space-around', margin: '0 -20px' }}>
                {photos.map((p, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} alt="" src={p.src} width={p.width} height={p.height} />
                ))}
            </div>
            <div style={{ display: 'flex', height: 62, margin: '-22px -20px 0', background: 'rgba(255,255,255,0.62)', border: '2px solid #ffffff', borderBottomColor: '#9f96cb' }} />
            <div style={{ display: 'flex', justifyContent: 'center', padding: '24px 0 30px', fontSize: 26 }}>theretrocircuit.com</div>
        </div>
    ), { ...OG_SIZE, fonts: await ogFonts() });
}
