import { ImageResponse } from 'next/og';
import { mascotSvg } from '../../components/console-v2/Mascot';
import type { Kind } from '../../components/console-v2/kind';
import { fetchHandhelds } from '../players/handhelds';
import { ogFonts, ogShelfPhoto, type OgImage } from './assets';
import { BrandMark, OG_SIZE } from './frame';

/* The picture a shared profile or stats link shows: a name, a line and up to three handhelds on
 * the ledge. */

const INK = '#17131f';
const uri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

export async function playerCard({ kind, name, line, ids }: { kind: Kind; name: string; line: string; ids: string[] }) {
    const mascot = mascotSvg(kind);
    // A few more than fit: a photo that is not see-through is skipped.
    const first = ids.slice(0, 6);
    const found = new Map((await fetchHandhelds(first)).map((h) => [h.id, h]));
    const photos = (await Promise.all(first.map((id) => ogShelfPhoto(found.get(id)?.photo ?? null, { width: 320, height: 200 })))).filter((p): p is OgImage => !!p).slice(0, 3);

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
