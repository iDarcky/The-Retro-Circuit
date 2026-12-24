/* Small pixel drawings that stand on the bottom edge of a band, drawn as text like the mascots
 * (console-v2/Mascot): one letter is one pixel, `.` is empty. `drift` rows float up and down. */

type Scene = { ink: Record<string, string>; drift?: string[]; rows: string[] };

const K = '#17131F';

const SCENES = {
    /** The brands' workshop. */
    factory: {
        ink: { K, m: '#8B5CF6', n: '#6D3FE0', h: '#C9B4FF', y: '#FACC15', d: '#4B2A9E', s: '#FFFFFF' },
        drift: [
            '..........ss................',
            '....sss..ssss...............',
            '...sssss..ss................',
            '....sss.....................',
        ],
        rows: [
            '.....KKKK...................',
            '.....KmnK...................',
            '.....KmnK....K.....K.....K..',
            '.....KmnK...KK....KK....KK..',
            '.....KmnK..KmK...KmK...KmK..',
            '.....KmnK.KmmK..KmmK..KmmK..',
            '.....KmnKKmmmK.KmmmK.KmmmK..',
            '..KKKKmnKmmmmKKmmmmKKmmmmK..',
            '..KhhhhhhhhhhhhhhhhhhhhhnK..',
            '..KhmmmmmmmmmmmmmmmmmmmmnK..',
            '..KmKKKKmKKKKmKKKKmKKKKmnK..',
            '..KmKyyKmKyyKmKyyKmKddKmnK..',
            '..KmKyyKmKyyKmKyyKmKddKmnK..',
            '..KmKKKKmKKKKmKKKKmKdyKmnK..',
            '..KmmmmmmmmmmmmmmmmKddKmnK..',
            '..KmmmmmmmmmmmmmmmmKddKmnK..',
        ],
    },
    /** News and guides: a folded paper. */
    paper: {
        ink: { K, w: '#FFFFFF', g: '#CFCBD8', t: '#6D3FE0', o: '#F08A3C', l: '#8D889B' },
        rows: [
            '..KKKKKKKKKKKKKKKKKKKK....',
            '..KwwwwwwwwwwwwwwwwwwK....',
            '..KwKKwKKwKKKKwKKKwKwK....',
            '..KwKKwKKwKwwwwKwKwKwKKKK.',
            '..KwKKKKKwKKKwwKwKwKwKggK.',
            '..KwwwwwwwwwwwwwwwwwwKgKK.',
            '..KwttttttttwllllllwwKggK.',
            '..KwtKKKKKKtwwwwwwwwwKggK.',
            '..KwtKooooKtwllllllwwKggK.',
            '..KwtKooooKtwwwwwwwwwKggK.',
            '..KwtKKKKKKtwlllllwwwKggK.',
            '..KwtKwKKoKtwwwwwwwwwKggK.',
            '..KwtKKKKKKtwllllllwwKggK.',
            '..KwttttttttwwwwwwwwwKggK.',
            '..KwwwwwwwwwwwwwwwwwwKggK.',
            '..KwlllllllwwllllllwwKggK.',
            '..KwwwwwwwwwwwwwwwwwwKggK.',
            '..KwllllllwwwlllllwwwKgK..',
            '..KwwwwwwwwwwwwwwwwwwKK...',
            '..KKKKKKKKKKKKKKKKKKKK....',
        ],
    },
} satisfies Record<string, Scene>;

function paths(rows: string[], y0 = 0) {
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
    return Object.entries(d);
}

export default function PixelScene({ name, className = '' }: { name: keyof typeof SCENES; className?: string }) {
    const { ink, rows, drift }: Scene = SCENES[name];
    const top = drift?.length ?? 0;
    const w = Math.max(...rows.map((r) => r.length));
    return (
        <svg
            viewBox={`0 0 ${w} ${rows.length + top}`}
            shapeRendering="crispEdges"
            aria-hidden="true"
            className={`block h-auto [--px:3.4px] lg:[--px:6px] ${className}`}
            style={{ width: `calc(${w} * var(--px))` }}
        >
            {drift && <g className="cp-drift">{paths(drift).map(([ch, d]) => <path key={ch} d={d} fill={ink[ch]} />)}</g>}
            {paths(rows, top).map(([ch, d]) => <path key={ch} d={d} fill={ink[ch]} />)}
        </svg>
    );
}
