import Link from '../ui/HoverPrefetchLink';
import { SYSTEM_KEYS, type SystemKey } from '../../lib/config/emulation';
import { CIRCUIT_SCORE_ARTICLE } from '../../lib/articles/slugs';
import Section, { inlineLink, Note } from './Section';

/* "What it plays": one short row, newest systems first, and the full list one click away. */

/** Newest and hardest first, with the names people use. */
const SYSTEMS: [SystemKey, string][] = [
    ['switch_state', 'Switch'], ['ps3_state', 'PS3'], ['xbox_360', 'Xbox 360'], ['wii_u', 'Wii U'], ['x3ds_state', '3DS'],
    ['wii_state', 'Wii'], ['gamecube_state', 'GameCube'], ['xbox', 'Xbox'], ['ps2_state', 'PS2'], ['psp_state', 'PSP'],
    ['dreamcast_state', 'Dreamcast'], ['n64_state', 'N64'], ['nds_state', 'Nintendo DS'], ['saturn_state', 'Saturn'],
    ['ps1_state', 'PlayStation'], ['gba_state', 'GBA'], ['gbc_state', 'Game Boy Color'], ['gb_state', 'Game Boy'],
    ['snes_state', 'SNES'], ['genesis_state', 'Genesis'], ['nes_state', 'NES'],
];
const KNOWN = new Set<string>(SYSTEMS.map(([k]) => k));
// A system added to the config but not to the list above still shows, under its own label.
if (process.env.NODE_ENV !== 'production') SYSTEM_KEYS.forEach((k) => { if (!KNOWN.has(k)) console.warn(`PlaysSection: no name for ${k}`); });

const GRADES = [
    { grade: 'Perfect', name: 'Perfect', meter: 5, tone: 'good' },
    { grade: 'Great', name: 'Great', meter: 4, tone: 'good' },
    { grade: 'Playable', name: 'Playable', meter: 3, tone: 'mid' },
    { grade: 'Struggles', name: 'Struggles', meter: 2, tone: 'mid' },
    { grade: 'Unplayable', name: 'Won’t run', meter: 0, tone: 'bad' },
] as const;

const TONE = {
    good: { title: 'Runs great', dot: 'bg-status-success', fill: 'var(--status-success)', max: 5 },
    mid: { title: 'Hit and miss', dot: 'bg-status-warning', fill: 'var(--status-warning)', max: 4 },
    bad: { title: 'Won’t run', dot: 'bg-fg-secondary', fill: 'var(--status-warning)', max: 3 },
} as const;

type Profile = Record<string, unknown> | null | undefined;
const systemsAt = (p: Profile, grades: readonly string[]) => SYSTEMS.filter(([k]) => grades.includes(String(p?.[k] ?? ''))).map(([, name]) => name);

export const hasGrades = (p: Profile) => systemsAt(p, GRADES.map((g) => g.grade)).length > 0;

function Meter({ n, fill }: { n: number; fill: string }) {
    return (
        <svg width="62" height="16" viewBox="0 0 62 16" shapeRendering="crispEdges" role="img" aria-label={`${n} out of 5`} className="block shrink-0">
            {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={i * 13} width="10" height="16" fill={i < n ? fill : 'var(--track)'} />)}
        </svg>
    );
}

export default function PlaysSection({ profile }: { profile: Profile }) {
    const cells = (['good', 'mid', 'bad'] as const)
        .map((tone) => ({ tone, systems: systemsAt(profile, GRADES.filter((g) => g.tone === tone).map((g) => g.grade)) }))
        .filter((c) => c.systems.length > 0);
    const total = cells.reduce((n, c) => n + c.systems.length, 0);
    const cols = ['', 'lg:grid-cols-1', 'lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]', 'lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,1fr)]'][cells.length];

    return (
        <Section id="playability" title="What it plays">
            <div className={`grid border-b border-line lg:border ${cols}`}>
                {cells.map(({ tone, systems }, i) => {
                    const t = TONE[tone];
                    // One left over is shorter to name than to count.
                    const max = systems.length === t.max + 1 ? t.max + 1 : t.max;
                    const left = systems.length - max;
                    return (
                        <div key={tone} className={`pt-3.5 pb-[15px] border-t border-line lg:border-t-0 lg:pt-5 lg:px-6 lg:pb-[22px] ${i ? 'lg:border-l' : ''}`}>
                            <div className="flex items-center gap-2.5 leading-[1.3] text-fg-secondary"><span aria-hidden="true" className={`shrink-0 w-3 h-3 ${t.dot}`} />{t.title}</div>
                            <div className="mt-1.5 text-[19px] lg:text-[21px] leading-[1.4] font-bold">
                                {systems.slice(0, max).map((s, k) => <span key={s}>{k > 0 && ', '}<span className="whitespace-nowrap">{s}</span></span>)}
                                {left > 0 && <span className="font-normal text-fg-secondary whitespace-nowrap"> and {left} {tone === 'good' ? 'older' : 'more'}</span>}
                            </div>
                        </div>
                    );
                })}
            </div>
            <details className="group mt-1.5">
                <summary className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer font-semibold text-link hover:text-fg">
                    {total === 1 ? 'See the grade' : `See all ${total} systems`}
                    <span aria-hidden="true" className="text-[22px] leading-none"><span className="group-open:hidden">+</span><span className="hidden group-open:inline">&minus;</span></span>
                </summary>
                <div className="pt-1.5 pb-1">
                    {GRADES.map((g) => ({ ...g, systems: systemsAt(profile, [g.grade]) })).filter((g) => g.systems.length > 0).map((g) => (
                        <div key={g.grade} className="lg:grid lg:grid-cols-[220px_minmax(0,1fr)] gap-6 py-3 lg:py-[11px] border-t border-line">
                            <div className="flex items-center justify-between gap-3.5"><span className="font-bold">{g.name}</span><Meter n={g.meter} fill={TONE[g.tone].fill} /></div>
                            <div className="mt-1 lg:mt-0 leading-[1.5]">{g.systems.join(', ')}</div>
                        </div>
                    ))}
                </div>
                <Note className="mt-2.5"><Link href={`/news/${CIRCUIT_SCORE_ARTICLE}`} className={inlineLink}>How we grade</Link></Note>
            </details>
        </Section>
    );
}
