/* The four mascots, one per kind of handheld, drawn as text: one letter is one pixel.
 * Colours are per drawing; `.` is empty. Hems, waving arms and eyelids are separate layers so
 * the CSS in components/look/look.css can move them. */

import type { Kind } from './kind';
import { KINDS } from './kind';

type Rect = [x: number, y: number, w: number, h: number];
interface Art {
    ink: Record<string, string>;
    rows: string[];
    /** Letter of the eyes, and what is under them when they move. The eyes end at row `faceEnd`. */
    eyes?: { ink: string; under: string; faceEnd: number };
    lids: { color: string; rects: Rect[] };
    /** How it moves on the spot. */
    move: string;
}

const BASE = { O: '#17131F', L: '#6D3FE0', K: '#17131F', w: '#FFFFFF', k: '#17131F' };

const ART: Record<Kind, Art> = {
    emulation: {
        ink: { ...BASE, m: '#8B5CF6', n: '#7443E0', h: '#C9B4FF', d: '#4B2A9E' },
        rows: [
            '......OOOOOO......',
            '....OOmmmmmmOO....',
            '...OmmhhmmmmmmO...',
            '..OmmhhmmmmmmmmO..',
            '..OmmhmmmmmmmmnO..',
            '.OmmmwwwmmmwwwmnO.',
            '.OmmwwwwwmwwwwwnO.',
            '.OmmkkwwwmkkwwwnO.',
            '.OmmkkwwwmkkwwwnO.',
            '.OmmmwwwmmmwwwmnO.',
            '.OmmmmmmmmmmmmmnO.',
            '.OmmmdmmmmmmmdmnO.',
            '.OmmdddmmmmdmmmnO.',
            '.OmmmdmmmmmmmmmnO.',
            '.OmmmmmmmmmmmmnnO.',
        ],
        eyes: { ink: 'k', under: 'w', faceEnd: 15 },
        lids: { color: '#8B5CF6', rects: [[4, 5, 5, 5], [10, 5, 5, 5]] },
        move: 'cp-float',
    },
    legacy: {
        ink: { ...BASE, B: '#D9D5CB', H: '#F1EEE6', S: '#AFAA9D', D: '#3C3C46', q: '#A9C73A', E: '#1E3A12', r: '#B8336A' },
        rows: [
            '.....OOOOOOOOOOO....',
            '....OHHHHHHHHHHBO...',
            '....OBBBBBBBBBBSO...',
            '....OBOOOOOOOOOSO...',
            '....OBOqqqqqqqOSO...',
            '....OBOqkqqqkqOSO...',
            '....OBOqkqqqkqOSO...',
            '....OBOqqqqqqqOSO...',
            '....OBOqEqqqEqOSO...',
            '..LLOBOqqEEEqqOSO...',
            '.LLLOBOqqqqqqqOSO...',
            '.LL.OBOOOOOOOOOSO...',
            '.LL.OBBBBBBBBBBSO...',
            '.LL.OBBDBBBBBrBSO...',
            'LLL.OBDDDBBrBBBSO...',
            'LLL.OBBDBBBBBBBSO...',
            '....OBBBBBBBSBSSO...',
            '....OBBBBBBSBSBSO...',
            '....OSSSSSSSSSSO....',
            '.....OOOOOOOOOO.....',
            '......LL....LL......',
            '......LL....LL......',
            '......LL....LL......',
            '.....KKK...KKK......',
        ],
        lids: { color: '#A9C73A', rects: [[8, 5, 1, 1], [12, 5, 1, 1]] },
        move: 'cp-hop',
    },
    pc_gaming: {
        ink: { ...BASE, W: '#FFFFFF', G: '#E4E8EE', S: '#B9C1CD', V: '#10151C', b: '#4DA3FF' },
        rows: [
            '..OOOOOOOOOOOOOO..',
            '.OWWWWWWWWWWWWWWO.',
            '.OWVVVVVVVVVVVVGO.',
            '.OWVVVVVVVVVVVVGO.',
            '.OWVVbbVVVVbbVVGO.',
            '.OWVVbbVVVVbbVVGO.',
            '.OWVVVVVVVVVVVVGO.',
            '.OWVVVVVVVVVVVVGO.',
            '.OGGGGGGGGGGGGGGO.',
            '..OOOOOOOOOOOOOO..',
            '.......OSSO.......',
            '.OOOOOOOOOOOOOOOO.',
            '.OWOWWWWWWWWWGOWO.',
            '.OWOWWWWWWWbWGOWO.',
            '.OWOWWWWWWWWWGOWO.',
            '.OWOWWWWWWWWWGOWO.',
            '.OSOGGGGGGGGGGOSO.',
            '.OOOOOOOOOOOOOOOO.',
            '....OWGO..OWGO....',
            '....OWGO..OWGO....',
            '...OSSSO..OSSSO...',
            '...OOOOO..OOOOO...',
        ],
        eyes: { ink: 'b', under: 'V', faceEnd: 10 },
        lids: { color: '#10151C', rects: [[5, 4, 2, 1], [11, 4, 2, 1]] },
        move: '',
    },
    fpga: {
        ink: { ...BASE, V: '#1F6B4F', v: '#2F9A72', g: '#C98A1B', y: '#FFE08A', p: '#F9A8D4' },
        rows: [
            '....g..g..g..g....',
            '...OOOOOOOOOOOO...',
            '..OvvvvvvvvvvvVO..',
            '.gOvyvvvvvvvvvVOg.',
            '..OvvvvvvvvvvvVO..',
            '.gOvwwvvvvvwwvVOg.',
            '..OvwkvvvvvwkvVO..',
            '.gOvwkvvvvvwkvVOg.',
            'LLOppvvkvvkvvppOLL',
            'LgOvvvvvkkvvvvVOgL',
            'L.OvvvvvvvvvvvVO.L',
            '.gOvvvvvvvvvvvVOg.',
            '..OVVVVVVVVVVVVO..',
            '...OOOOOOOOOOOO...',
            '....g..g..g..g....',
            '.....LL....LL.....',
            '.....LL....LL.....',
            '....KKK...KKK.....',
        ],
        lids: { color: '#2F9A72', rects: [[4, 5, 2, 2], [11, 5, 2, 2]] },
        move: 'cp-hop',
    },
};

/** The ghost's rippling hem, in two steps. */
const HEM = [
    ['.OmmmmOmmmmOmmmnO.', '..OmmO.OmmO.OmnO..', '...OO...OO...OO...'],
    ['.OmmOmmmmOmmmOmnO.', '.OmO.OmmO.OmO.OnO.', '..O...OO...O...O..'],
];
/** The grey brick's raised arm, in two steps. */
const WAVE: Rect[][] = [
    [[17, 10, 2, 2], [18, 9, 2, 2], [19, 7, 2, 2], [20, 5, 2, 2], [20, 3, 3, 2]],
    [[17, 10, 2, 2], [18, 8, 2, 3], [19, 5, 2, 3], [18, 3, 3, 2]],
];

/** One path per colour, so a whole drawing is a handful of elements. */
function paths(rows: string[], ink: Record<string, string>, y0 = 0) {
    const d: Record<string, string> = {};
    rows.forEach((r, y) => {
        for (let x = 0; x < r.length;) {
            const ch = r[x];
            let n = 1;
            while (r[x + n] === ch) n++;
            if (ch !== '.') d[ch] = `${d[ch] ?? ''}M${x} ${y + y0}h${n}v1h-${n}z`;
            x += n;
        }
    });
    return Object.entries(d).map(([ch, path]) => ({ ch, path, fill: ink[ch] }));
}

const swap = (rows: string[], end: number, f: (ch: string) => string) => rows.map((r, y) => (y < end ? [...r].map(f).join('') : r));

function Layer({ rows, ink, ghost, y0 }: { rows: string[]; ink: Record<string, string>; ghost: boolean; y0?: number }) {
    return paths(rows, ink, y0).map((p) => (
        <path key={p.ch} d={p.path} fill={p.fill} className={ghost && p.ch === 'm' ? 'cp-mimic' : ghost && p.ch === 'n' ? 'cp-mimic-dark' : undefined} />
    ));
}

export default function Mascot({ kind, className = '' }: { kind: Kind; className?: string }) {
    const { ink, rows, eyes, lids, move } = ART[kind];
    const ghost = kind === 'emulation';
    const w = kind === 'legacy' ? 23 : Math.max(...rows.map((r) => r.length));
    const h = rows.length + (ghost ? 4 : 0);
    const body = eyes ? swap(rows, eyes.faceEnd, (c) => (c === eyes.ink ? eyes.under : c)) : rows;
    const look = eyes ? swap(rows, eyes.faceEnd, (c) => (c === eyes.ink ? c : '.')).slice(0, eyes.faceEnd) : null;
    const lid = (
        <g className="cp-lid">
            {lids.rects.map(([x, y, a, b]) => <rect key={x} x={x} y={y} width={a} height={b} fill={lids.color} className={ghost ? 'cp-mimic' : undefined} />)}
            {ghost && [5, 11].map((x) => <rect key={`line${x}`} x={x} y={8} width={3} height={1} fill={ink.K} />)}
        </g>
    );
    return (
        <span className={`block cp-walk ${className}`} style={{ aspectRatio: `${w} / ${h}` }}>
            <span className={`block ${kind === 'fpga' ? 'cp-flip' : ''}`}>
                <span className={`block ${move}`}>
                    <svg viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" role="img" aria-label={`${KINDS[kind].mascot}, the ${KINDS[kind].label} mascot`} className="block w-full h-auto">
                        <Layer rows={body} ink={ink} ghost={ghost} />
                        {ghost && HEM.map((hem, i) => <g key={i} className={i ? 'cp-hem-b' : 'cp-hem-a'}><Layer rows={hem} ink={ink} ghost y0={rows.length} /></g>)}
                        {kind === 'legacy' && WAVE.map((arm, i) => (
                            <g key={i} className={`${i ? 'cp-hem-b' : 'cp-hem-a'} cp-slow`}>
                                {arm.map(([x, y, a, b]) => <rect key={`${x}-${y}`} x={x} y={y} width={a} height={b} fill={ink.L} />)}
                            </g>
                        ))}
                        {look && <g className={ghost ? 'cp-look-ghost' : 'cp-look'}><Layer rows={look} ink={ink} ghost={false} />{!ghost && lid}</g>}
                        {(ghost || !look) && lid}
                    </svg>
                </span>
            </span>
        </span>
    );
}

/** Pixels across, so every mascot is drawn at the same pixel size. */
export const mascotColumns = (kind: Kind) => (kind === 'legacy' ? 23 : Math.max(...ART[kind].rows.map((r) => r.length)));

/** The mascot standing still, as one SVG text, for the link preview cards (Satori draws no CSS). */
export function mascotSvg(kind: Kind): { svg: string; width: number; height: number } {
    const { ink, rows } = ART[kind];
    const all = kind === 'emulation' ? [...rows, ...HEM[0]] : rows;
    const width = Math.max(...all.map((r) => r.length)), height = all.length;
    const body = paths(all, ink).map((p) => `<path d="${p.path}" fill="${p.fill}"/>`).join('');
    return { width, height, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width * 7}" height="${height * 7}" shape-rendering="crispEdges">${body}</svg>` };
}
