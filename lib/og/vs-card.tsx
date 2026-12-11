import { ImageResponse } from 'next/og';
import { C, Dots, OG_SIZE, RainbowBar, BrandMark, nameSize } from './frame';
import type { OgFont, OgImage } from './assets';

/* The link preview of a VS comparison (1200 x 630): the comparison page's arcade split,
 * one box cut by a diagonal into a blue and a red half, each with its photo, brand, name,
 * price and Circuit Score, and the white VS badge on the seam. With no pair (the bare
 * /arena hub) the halves say Player 1 and Player 2.
 *
 * A pure function of fetched data, like console-card, so it renders without a database. */

export { OG_SIZE };

export interface VsSideCard {
    brand?: string;
    name: string;
    /** Pre-formatted, e.g. "$219". */
    priceLabel?: string | null;
    scoreValue?: string | null;
    /** The pixel-art image from ogPhoto(), already sized for the box, or null. */
    image?: OgImage | null;
}

const W = OG_SIZE.width;
const SPLIT_H = 630 - 10 - 84; // below the colour bar and the top band
const LEAN = 44;

function Half({ s, tag, right }: { s: VsSideCard | null; tag: string; right: boolean }) {
    const align = right ? 'flex-end' : 'flex-start';
    const name = s?.name ?? (right ? 'Player 2' : 'Player 1');
    return (
        <div style={{
            display: 'flex', flexDirection: 'column', width: '50%', height: '100%',
            padding: right ? '26px 44px 30px 96px' : '26px 96px 30px 44px', alignItems: align, color: '#ffffff',
        }}>
            <div style={{ display: 'flex', fontFamily: 'Pixel', fontSize: 20 }}>{tag}</div>
            <div style={{ display: 'flex', width: '100%', height: 220, alignItems: 'center', justifyContent: 'center', marginTop: 8 }}>
                {s?.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.image.src} alt="" width={s.image.width} height={s.image.height} style={{ objectFit: 'contain' }} />
                ) : (
                    <div style={{ display: 'flex', fontFamily: 'Pixel', fontSize: 64, color: 'rgba(255,255,255,0.85)' }}>?</div>
                )}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', marginTop: 'auto', alignItems: align, width: '100%' }}>
                {s?.brand ? <div style={{ display: 'flex', fontFamily: 'GeistMono', fontSize: 22, color: 'rgba(255,255,255,0.78)', marginBottom: 6 }}>{s.brand}</div> : null}
                <div style={{ display: 'flex', fontSize: nameSize(name, 46, 38, 32), fontWeight: 700, lineHeight: 1.05, letterSpacing: -1, textAlign: right ? 'right' : 'left', justifyContent: align }}>{name}</div>
                {s ? (
                    <div style={{ display: 'flex', gap: 36, marginTop: 16 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: align }}>
                            <div style={{ display: 'flex', fontFamily: 'GeistMono', fontSize: 17, color: 'rgba(255,255,255,0.78)' }}>Launch price</div>
                            <div style={{ display: 'flex', fontSize: 34, fontWeight: 600, marginTop: 4 }}>{s.priceLabel || '—'}</div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: align }}>
                            <div style={{ display: 'flex', fontFamily: 'GeistMono', fontSize: 17, color: 'rgba(255,255,255,0.78)' }}>Circuit Score</div>
                            <div style={{ display: 'flex', fontSize: 34, fontWeight: 600, marginTop: 4 }}>{s.scoreValue || '—'}</div>
                        </div>
                    </div>
                ) : null}
            </div>
        </div>
    );
}

export function VsCard({ a, b }: { a: VsSideCard | null; b: VsSideCard | null }) {
    const mid = W / 2;
    const hub = !a || !b;
    return (
        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: C.page, color: C.fg, fontFamily: 'Geist' }}>
            <RainbowBar height={10} />
            <div style={{ display: 'flex', height: 84, alignItems: 'center', justifyContent: 'space-between', padding: '0 44px' }}>
                <BrandMark accent="#3b82f6" size={18} />
                <div style={{ display: 'flex', fontFamily: 'GeistMono', fontSize: 20, color: C.fgSecondary }}>
                    {hub ? 'VS Mode · compare any two handhelds' : 'VS Mode · head to head'}
                </div>
            </div>

            <div style={{ display: 'flex', position: 'relative', width: W, height: SPLIT_H }}>
                <svg width={W} height={SPLIT_H} viewBox={`0 0 ${W} ${SPLIT_H}`} style={{ position: 'absolute', left: 0, top: 0 }}>
                    <polygon points={`0,0 ${mid + LEAN},0 ${mid - LEAN},${SPLIT_H} 0,${SPLIT_H}`} fill={C.blue} />
                    <polygon points={`${mid + LEAN},0 ${W},0 ${W},${SPLIT_H} ${mid - LEAN},${SPLIT_H}`} fill={C.red} />
                </svg>
                <Dots width={W} height={SPLIT_H} />
                <Half s={a} tag="P1" right={false} />
                <Half s={b} tag="P2" right />
                <div style={{
                    display: 'flex', position: 'absolute', left: mid - 52, top: 128, width: 104, height: 72,
                    alignItems: 'center', justifyContent: 'center', background: '#ffffff', color: '#000000',
                    fontFamily: 'Pixel', fontSize: 30,
                }}>VS</div>
            </div>
        </div>
    );
}

export function renderVsCard(a: VsSideCard | null, b: VsSideCard | null, fonts: OgFont[]) {
    return new ImageResponse(<VsCard a={a} b={b} />, { ...OG_SIZE, fonts });
}
