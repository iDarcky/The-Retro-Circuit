import { ImageResponse } from 'next/og';
import { C, Dots, OG_SIZE, RainbowBar, BrandMark } from './frame';
import type { OgFont } from './assets';

/* The link preview of a Golden D-Pad Awards page (1200 x 630), as a pure function so it can be
 * rendered without a database. Dark page, the six-colour bar, the site mark, the pixel trophy on
 * a gold panel. It names no winner, so a shared link doesn't spoil the reveal.
 *
 * Satori rule: a <div> with more than one child needs an explicit display. */

export { OG_SIZE };

const GOLD = '#facc15';

export interface AwardsCardData {
    year: number;
    tagline: string;
    /** e.g. ["10 awards", "5 specials", "1 handheld of the year"] */
    facts: string[];
    /** Said under the title in place of the tagline, e.g. "are now live." */
    headline?: string;
    /** In place of the facts: a line and an address, e.g. "Go check them at" + the page. */
    cta?: { lead: string; url: string };
}

/** The awards trophy (components/awards/Trophy.tsx) as an SVG image, drawn crisp at any size. */
function trophySrc(): string {
    const [edge, face, light, detail] = ['#a16207', GOLD, '#fef08a', '#ca8a04'];
    const r = (x: number, y: number, w: number, h: number, f: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 36" shape-rendering="crispEdges">${[
        r(11, 2, 10, 26, edge), r(3, 10, 26, 10, edge), r(12, 3, 8, 24, face), r(4, 11, 24, 8, face),
        r(12, 3, 8, 2, light), r(4, 11, 2, 8, light), r(14, 13, 4, 4, detail), r(15, 5, 2, 3, detail),
        r(15, 22, 2, 3, detail), r(7, 14, 3, 2, detail), r(22, 14, 3, 2, detail), r(13, 28, 6, 2, edge),
        r(8, 30, 16, 5, '#26262c'), r(9, 31, 14, 3, '#17171b'), r(10, 32, 12, 1, face),
    ].join('')}</svg>`;
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

export function AwardsCard({ d }: { d: AwardsCardData }) {
    const panel = { width: 430, height: 620 };
    return (
        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: C.page, color: C.fg, fontFamily: 'Geist' }}>
            <RainbowBar height={10} />
            <div style={{ display: 'flex', flex: 1 }}>
                {/* The words sit centred on the card's height, level with the trophy; the site mark stays top left. */}
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', position: 'relative', flex: 1, padding: '0 56px' }}>
                    <div style={{ display: 'flex', position: 'absolute', left: 56, top: 40 }}>
                        <BrandMark accent={GOLD} size={18} />
                    </div>
                    <div style={{ display: 'flex', fontFamily: 'GeistMono', fontSize: 24, color: C.fgSecondary, marginBottom: 18 }}>The Retro Circuit&apos;s</div>
                    <div style={{ display: 'flex', fontFamily: 'Pixel', fontSize: 54, lineHeight: 1.3, color: GOLD }}>Golden D-Pad</div>
                    <div style={{ display: 'flex', fontFamily: 'Pixel', fontSize: 54, lineHeight: 1.3 }}>{`Awards ${d.year}`}</div>
                    {d.headline ? (
                        <div style={{ display: 'flex', marginTop: 20, fontSize: 46, fontWeight: 700, letterSpacing: -1 }}>{d.headline}</div>
                    ) : (
                        <div style={{ display: 'flex', marginTop: 22, fontSize: 34, fontWeight: 600, letterSpacing: -0.5, color: C.fgSecondary }}>{d.tagline}</div>
                    )}
                    {d.cta ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignSelf: 'flex-start', marginTop: 30, border: `1px solid ${GOLD}`, background: C.card, padding: '14px 20px' }}>
                            <div style={{ display: 'flex', fontFamily: 'GeistMono', fontSize: 20, color: C.fgSecondary }}>{d.cta.lead}</div>
                            <div style={{ display: 'flex', marginTop: 6, fontFamily: 'GeistMono', fontSize: 28, color: GOLD }}>{d.cta.url}</div>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', gap: 10, marginTop: 34 }}>
                            {d.facts.map((f) => (
                                <div key={f} style={{ display: 'flex', border: `1px solid ${C.line}`, background: C.card, padding: '7px 12px', fontFamily: 'GeistMono', fontSize: 20, color: C.fgSecondary }}>{f}</div>
                            ))}
                        </div>
                    )}
                </div>
                <div style={{ display: 'flex', position: 'relative', width: panel.width, height: panel.height, background: GOLD, alignItems: 'center', justifyContent: 'center' }}>
                    <Dots width={panel.width} height={panel.height} color="rgba(10,10,12,0.14)" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img alt="" src={trophySrc()} width={256} height={288} style={{ display: 'flex' }} />
                    <div style={{ display: 'flex', position: 'absolute', left: 0, right: 0, bottom: 34, justifyContent: 'center', fontFamily: 'GeistMono', fontSize: 20, color: C.page }}>theretrocircuit.com</div>
                </div>
            </div>
        </div>
    );
}

export function renderAwardsCard(d: AwardsCardData, fonts: OgFont[]) {
    return new ImageResponse(<AwardsCard d={d} />, { ...OG_SIZE, fonts });
}
