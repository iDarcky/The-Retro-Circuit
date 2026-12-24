import type { SpecIcon } from '../../lib/consoles/spec-sheet';

/* Pixel icons of the console page, on a 16 by 16 grid: [x, y, width, height] per block. */

type Rect = [number, number, number, number];

const ICONS: Record<SpecIcon, Rect[]> = {
    screen: [[0, 2, 16, 2], [0, 12, 16, 2], [0, 2, 2, 12], [14, 2, 2, 12], [4, 8, 2, 2], [6, 6, 2, 2]],
    pad: [[6, 1, 4, 14], [1, 6, 14, 4]],
    chip: [[3, 3, 10, 2], [3, 11, 10, 2], [3, 3, 2, 10], [11, 3, 2, 10], [7, 7, 2, 2], [5, 0, 2, 3], [9, 0, 2, 3], [5, 13, 2, 3], [9, 13, 2, 3], [0, 5, 3, 2], [0, 9, 3, 2], [13, 5, 3, 2], [13, 9, 3, 2]],
    size: [[9, 1, 6, 2], [13, 1, 2, 6], [11, 3, 2, 2], [9, 5, 2, 2], [5, 9, 2, 2], [3, 11, 2, 2], [1, 13, 6, 2], [1, 9, 2, 6]],
    memory: [[0, 3, 16, 2], [0, 9, 16, 2], [0, 3, 2, 8], [14, 3, 2, 8], [4, 6, 2, 2], [7, 6, 2, 2], [10, 6, 2, 2], [2, 11, 2, 2], [6, 11, 2, 2], [10, 11, 2, 2]],
    battery: [[0, 4, 14, 2], [0, 10, 14, 2], [0, 4, 2, 8], [12, 4, 2, 8], [14, 6, 2, 4], [3, 7, 6, 2]],
    system: [[3, 1, 2, 2], [11, 1, 2, 2], [4, 3, 8, 2], [2, 5, 12, 3], [2, 8, 3, 2], [7, 8, 2, 2], [11, 8, 3, 2], [2, 10, 12, 3]],
    window: [[1, 2, 14, 3], [1, 5, 2, 9], [13, 5, 2, 9], [3, 12, 10, 2], [5, 7, 2, 3], [8, 7, 3, 3]],
    games: [[5, 0, 6, 2], [3, 2, 2, 1], [11, 2, 2, 1], [2, 3, 2, 2], [12, 3, 2, 2], [0, 5, 2, 6], [14, 5, 2, 6], [2, 11, 2, 2], [12, 11, 2, 2], [3, 13, 2, 1], [11, 13, 2, 1], [5, 14, 6, 2], [6, 6, 4, 4]],
    wifi: [[3, 2, 10, 2], [1, 4, 2, 2], [13, 4, 2, 2], [5, 7, 6, 2], [3, 9, 2, 2], [11, 9, 2, 2], [7, 12, 2, 2]],
};

export function PixelIcon({ name, className = '' }: { name: SpecIcon; className?: string }) {
    return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" fill="currentColor" aria-hidden="true" className={`shrink-0 block ${className}`}>
            {ICONS[name].map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} />)}
        </svg>
    );
}

const MARKS = {
    yes: 'M1 5h1v1h1v1h1V6h1V5h1V4h1V3h1V2h1v2H8v1H7v1H6v1H5v1H4v1H3V8H2V7H1z',
    no: 'M1 1h2v1h1v1h2V2h1V1h2v2H8v1H7v2h1v1h1v2H7V8H6V7H4v1H3v1H1V7h1V6h1V4H2V3H1z',
    plus: 'M4 1h2v3h3v2H6v3H4V6H1V4h3z',
    minus: 'M1 4h8v2H1z',
} as const;

/** Pixel tick, cross, plus and minus. `label` when the mark carries the meaning on its own. */
export function PixelMark({ name, label, className = '' }: { name: keyof typeof MARKS; label?: string; className?: string }) {
    return (
        <svg viewBox="0 0 10 10" shapeRendering="crispEdges" fill="currentColor" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={`shrink-0 block ${className}`}>
            <path d={MARKS[name]} />
        </svg>
    );
}
