import { ImageResponse } from 'next/og';
import { C, Dots, OG_SIZE, RainbowBar, BrandMark, Tag, nameSize } from './frame';
import type { OgFont, OgImage } from './assets';

/* The link preview of a console page (1200 x 630), as a pure function of fetched data,
 * so it can be rendered in a test without a database.
 *
 * Same family as the Finder share image: dark page, six-colour bar, the site mark, and
 * the photo on a solid panel with the dot grid, here in the Vault's cyan.
 *
 * Satori rule: a <div> with more than one child needs an explicit display. Labels are
 * precomputed into single strings so nobody editing one has to know that. */

export { OG_SIZE };

export interface ConsoleCardData {
    name: string;
    brand?: string;
    /** Pre-formatted, e.g. "$309". */
    priceLabel?: string | null;
    /** Pre-formatted, e.g. "87". */
    scoreValue?: string | null;
    /** reach / polish / feel, each 0-100, for the three-colour bar. */
    scoreParts?: { reach: number; polish: number; feel: number } | null;
    /** The pixel-art image from ogPhoto(), already sized for the box, or null. */
    image?: OgImage | null;
    facts?: string[];
}

export function ConsoleCard({ d }: { d: ConsoleCardData }) {
    const name = d.name || 'Unknown device';
    const facts = (d.facts ?? []).slice(0, 4);
    const size = nameSize(name, 68, 56, 46);
    const parts = d.scoreParts;

    return (
        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: C.page, color: C.fg, fontFamily: 'Geist' }}>
            <RainbowBar height={10} />
            <div style={{ display: 'flex', flex: 1, padding: '40px 56px 44px' }}>
                {/* Words */}
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1, paddingRight: 44 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <BrandMark accent={C.cyan} size={18} />
                        <div style={{ display: 'flex', fontFamily: 'GeistMono', fontSize: 18, color: C.fgMuted }}>theretrocircuit.com</div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'center' }}>
                        {d.brand ? <div style={{ display: 'flex', fontFamily: 'GeistMono', fontSize: 26, color: C.cyan, marginBottom: 8 }}>{d.brand}</div> : null}
                        <div style={{ display: 'flex', fontSize: size, fontWeight: 700, lineHeight: 1.04, letterSpacing: -1.5 }}>{name}</div>
                        {facts.length ? (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 24 }}>
                                {facts.map((f) => (
                                    <div key={f} style={{ display: 'flex', border: `1px solid ${C.line}`, background: C.card, padding: '7px 12px', fontFamily: 'GeistMono', fontSize: 20, color: C.fgSecondary }}>{f}</div>
                                ))}
                            </div>
                        ) : null}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 48, borderTop: `1px solid ${C.line}`, paddingTop: 22 }}>
                        {d.priceLabel ? (
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <div style={{ display: 'flex', fontFamily: 'GeistMono', fontSize: 18, color: C.fgMuted, marginBottom: 8 }}>Launch price</div>
                                <div style={{ display: 'flex', fontSize: 44, fontWeight: 600, lineHeight: 1 }}>{d.priceLabel}</div>
                            </div>
                        ) : null}
                        {d.scoreValue ? (
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <div style={{ display: 'flex', fontFamily: 'GeistMono', fontSize: 18, color: C.fgMuted, marginBottom: 8 }}>Circuit Score</div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                                    <div style={{ display: 'flex', fontSize: 44, fontWeight: 600, lineHeight: 1 }}>{d.scoreValue}</div>
                                    {parts ? (
                                        <div style={{ display: 'flex', width: 150, height: 10, border: '1px solid rgba(255,255,255,0.35)' }}>
                                            <div style={{ display: 'flex', width: `${parts.reach}%`, background: '#8b5cf6' }} />
                                            <div style={{ display: 'flex', width: `${parts.polish}%`, background: '#22d3ee' }} />
                                            <div style={{ display: 'flex', width: `${parts.feel}%`, background: '#34d399' }} />
                                        </div>
                                    ) : null}
                                </div>
                            </div>
                        ) : null}
                    </div>
                </div>

                {/* Photo on the Vault panel */}
                <div style={{ display: 'flex', flexDirection: 'column', position: 'relative', width: 470, background: C.cyanDeep, padding: 24 }}>
                    <Dots width={470} height={536} />
                    <div style={{ display: 'flex' }}><Tag text="Handheld specs" /></div>
                    <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                        {d.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={d.image.src} alt="" width={d.image.width} height={d.image.height} style={{ objectFit: 'contain' }} />
                        ) : (
                            <div style={{ display: 'flex', fontFamily: 'Pixel', fontSize: 22, color: 'rgba(255,255,255,0.8)' }}>No photo yet</div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export function renderConsoleCard(d: ConsoleCardData, fonts: OgFont[]) {
    return new ImageResponse(<ConsoleCard d={d} />, { ...OG_SIZE, fonts });
}
