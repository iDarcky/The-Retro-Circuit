/* Pieces shared by the link preview cards (1200 x 630), in the design system's look:
 * square, flat, dark, the six-colour bar on top, the site mark, pixel titles.
 *
 * Satori rule: a <div> with more than one child needs an explicit display. Everything
 * here sets display: flex and passes single, precomputed strings as text. */

export const OG_SIZE = { width: 1200, height: 630 };

export const C = {
    page: '#0a0a0c',
    card: '#111114',
    raised: '#17171b',
    line: '#2a2a2e',
    fg: '#f4f4f5',
    fgSecondary: '#a1a1aa',
    fgMuted: '#71717a',
    cyan: '#22d3ee',
    cyanDeep: '#0e7490',
    blue: '#1d4ed8',
    red: '#b91c1c',
} as const;

export const RAINBOW = ['#8b5cf6', '#22d3ee', '#facc15', '#34d399', '#fb923c', '#f472b6'];

/** The faint dot grid used behind the VS halves and the Finder winner, as an absolutely
 *  placed layer (Satori draws no repeating CSS gradients, so it is an SVG pattern). */
export function Dots({ width, height, gap = 22, size = 2, color = 'rgba(255,255,255,0.16)' }: { width: number; height: number; gap?: number; size?: number; color?: string }) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs><pattern id="d" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse"><rect x="${gap / 2}" y="${gap / 2}" width="${size}" height="${size}" fill="${color}"/></pattern></defs><rect width="100%" height="100%" fill="url(#d)"/></svg>`;
    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img alt="" width={width} height={height} src={`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`} style={{ position: 'absolute', left: 0, top: 0 }} />
    );
}

export function RainbowBar({ height = 10 }: { height?: number }) {
    return (
        <div style={{ display: 'flex', width: '100%', height }}>
            {RAINBOW.map((c) => <div key={c} style={{ display: 'flex', flex: 1, background: c }} />)}
        </div>
    );
}

/** The site's mark: four face buttons, the name in the pixel font, then "_" in the page colour. */
export function BrandMark({ accent, size = 18, color = C.fg }: { accent: string; size?: number; color?: string }) {
    const s = Math.round(size * 0.4), g = Math.max(2, Math.round(size / 11));
    const sq = (bg: string) => <div style={{ display: 'flex', width: s, height: s, background: bg }} />;
    const gap = <div style={{ display: 'flex', width: s, height: s }} />;
    return (
        <div style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: g }}>
                <div style={{ display: 'flex', gap: g }}>{gap}{sq('#8b5cf6')}{gap}</div>
                <div style={{ display: 'flex', gap: g }}>{sq('#22d3ee')}{gap}{sq('#ef4444')}</div>
                <div style={{ display: 'flex', gap: g }}>{gap}{sq('#fb923c')}{gap}</div>
            </div>
            <div style={{ display: 'flex', marginLeft: Math.round(size * 0.6), fontFamily: 'Pixel', fontSize: size, color }}>RETRO CIRCUIT</div>
            <div style={{ display: 'flex', fontFamily: 'Pixel', fontSize: size, color: accent }}>_</div>
        </div>
    );
}

/** A small filled label, like the "Best match" tag on the Finder card. */
export function Tag({ text, bg = '#ffffff', fg = '#000000', size = 20 }: { text: string; bg?: string; fg?: string; size?: number }) {
    return (
        <div style={{ display: 'flex', background: bg, color: fg, fontFamily: 'GeistMono', fontSize: size, padding: '6px 12px' }}>{text}</div>
    );
}

/** Shrink a name's font size so long names still fit on two lines. */
export function nameSize(name: string, big: number, small: number, smallest: number) {
    if (name.length <= 16) return big;
    if (name.length <= 26) return small;
    return smallest;
}
