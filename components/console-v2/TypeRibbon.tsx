/* The console type, as a diagonal ribbon across the photo's top-left corner, with the
 * type's pixel buddy walking up and down on top of it. Owner's pick, 2026-12-08
 * (mockup https://claude.ai/artifact/U3wZxc2HiSqgbwbCryU45x, boards 9-10, option C).
 *
 * Each buddy is a tiny pixel drawing kept as text below (one string per row), so a pixel
 * can be changed by hand. Motion lives in app/globals.css (typeRibbon*), all behind
 * prefers-reduced-motion. Sits inside the photo box, which clips it. */

import type { FC, ReactNode } from 'react';

type Kind = 'emulation' | 'legacy' | 'pc_gaming' | 'fpga';

/* Palette letters: w body, k dark, K Bit's dark, c accent, C Bit cyan, P Bit pink, m colour-changing body. */
const INK: Record<string, string> = {
    w: '#f4f4f5',
    k: '#0a0a0c',
    K: '#06101C',
    C: '#22EAF8',
    P: '#F04ACB',
};

interface Buddy {
    name: string;
    label: string;
    line: string;
    accent: string;
    art: string[];
}

export const TYPE_BUDDIES: Record<Kind, Buddy> = {
    emulation: {
        name: 'Mimic', label: 'Emulation', line: 'Plays games from older systems', accent: '#22d3ee',
        // A blob that keeps changing colour, because it copies other consoles.
        art: ['..mmmmmm..', '.mmmmmmmm.', 'mmkmmmmkmm', 'mmkmmmmkmm', 'mmmmmmmmmm', 'mmmkkkkmmm', 'mmmmmmmmmm', 'mmmmmmmmmm', 'm.mm..mm.m', 'm..m..m..m'],
    },
    legacy: {
        name: 'Bitty', label: 'Original', line: 'The real console, plays its own games', accent: '#22EAF8',
        // Bit's little sibling: the same handheld body, cyan screen face, pink arms and legs.
        art: [
            '.CCCCCCCCCC.',
            '.CKKKKKKKKC.',
            '.CKCCCCCCKC.',
            '.CKCkCCkCKCP',
            '.CKCkCCkCKCP',
            '.CKCCCCCCKC.',
            '.CKCkCCkCKC.',
            '.CKCCkkCCKC.',
            '.CKKKKKKKKC.',
            '.CKKCKKKCKC.',
            'PCKCCCKCKKC.',
            'PCKKCKKKKKC.',
            '.CCCCCCCCCC.',
            '..PP....PP..',
            '.PPP...PPP..',
        ],
    },
    pc_gaming: {
        name: 'Lappy', label: 'PC', line: 'Runs Windows or SteamOS games', accent: '#22d3ee',
        art: ['.wwwwwwww.', '.wkkkkkkw.', '.wkcccckw.', '.wkcccckw.', '.wkkkkkkw.', '.wwwwwwww.', 'wwwwwwwwww', 'wkwkwkwkww', '..w....w..', '.ww....ww.'],
    },
    fpga: {
        name: 'Chipper', label: 'FPGA', line: 'Rebuilds old chips in hardware, plays real carts', accent: '#34d399',
        art: ['...w..w...', '..wwwwww..', '.wkkkkkkw.', 'wwkwkkwkww', '.wkkkkkkw.', 'wwkkcckkww', '.wkkkkkkw.', '..wwwwww..', '...w..w...', '..w....w..'],
    },
};

/** The buddy as an SVG of square pixels. `px` is the size of one pixel. */
export const PixelBuddy: FC<{ kind: Kind; px?: number; className?: string }> = ({ kind, px = 3, className = '' }) => {
    const b = TYPE_BUDDIES[kind];
    const rows = b.art;
    const w = Math.max(...rows.map((r) => r.length));
    const rects: ReactNode[] = [];
    rows.forEach((row, y) => {
        row.split('').forEach((ch, x) => {
            if (ch === '.') return;
            if (ch === 'm') {
                rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} className="type-buddy-mimic" fill="#8b5cf6" />);
                return;
            }
            const fill = ch === 'c' ? b.accent : (INK[ch] ?? INK.w);
            rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={fill} className={ch === 'c' ? 'type-buddy-blink' : undefined} />);
        });
    });
    return (
        <svg
            aria-hidden="true"
            width={w * px}
            height={rows.length * px}
            viewBox={`0 0 ${w} ${rows.length}`}
            shapeRendering="crispEdges"
            className={className}
        >
            {rects}
        </svg>
    );
};

export function isTypeKind(v: unknown): v is Kind {
    return v === 'emulation' || v === 'legacy' || v === 'pc_gaming' || v === 'fpga';
}

/** The ribbon with its buddy. Render inside a `relative overflow-hidden` box. */
const TypeRibbon: FC<{ kind: Kind }> = ({ kind }) => {
    const b = TYPE_BUDDIES[kind];
    // One frame shared by the band and the buddy's path, rotated -45deg across the corner.
    const frame = 'absolute top-[54px] -left-[54px] w-[260px] h-[32px] md:top-[66px] md:-left-[60px] md:w-[300px] md:h-[34px] -rotate-45';
    return (
        <div className="pointer-events-none absolute inset-0 z-10">
            <div className={`${frame} type-ribbon-drop flex items-center justify-center bg-fg text-surface-page border-y-2 border-surface-page`}>
                <span className="font-pixel text-ds-caption leading-none">{b.label}</span>
                <span className="sr-only">: {b.line}</span>
            </div>
            <div className={frame} aria-hidden="true">
                {/* walk along the band, then stand upright (+45deg), then turn and hop */}
                <span className="type-buddy-walk absolute bottom-[calc(100%+10px)] left-[70px] md:left-[92px] block">
                    <span className="block rotate-45 scale-75 md:scale-100 origin-bottom">
                        <span className="type-buddy-flip block">
                            <PixelBuddy kind={kind} px={4} className="type-buddy-hop block" />
                        </span>
                    </span>
                </span>
            </div>
        </div>
    );
};

export default TypeRibbon;
