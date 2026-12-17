'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from '../ui/HoverPrefetchLink';
import { ArrowRight } from 'lucide-react';
import { CURTAIN_KEY } from './VsCurtain';
import { pairKey } from '../../lib/arena/indexable';
import DevicePicker, { type PickerConsole } from './DevicePicker';
import { SIDE } from './side';
import { logEvent, setVia } from '../../lib/analytics/events';
import { rememberOrder } from '../../lib/arena/pick-order';

/* /arena with nothing (or one side) picked. Arcade split (chosen 2026-11-30): two
 * full-colour halves, player 1 blue and player 2 red, cut by a diagonal seam with the VS
 * badge on it; stacked on phones. Fight slams the halves together, throws pixel sparks,
 * stamps the badge and floods the screen in the two colours before the comparison opens. */

const SPARKS = Array.from({ length: 14 }, (_, i) => {
    const ang = (Math.PI * 2 * i) / 14, r = 70 + (i % 4) * 28;
    return { dx: `${Math.round(Math.cos(ang) * r)}px`, dy: `${Math.round(Math.sin(ang) * r)}px`, c: i % 3 ? '#fff' : i % 2 ? '#93c5fd' : '#fca5a5' };
});

function Slot({ n, value, others, onPick, onClear, suggested = [] }: {
    n: 'a' | 'b';
    value: PickerConsole | null;
    others: PickerConsole[];
    /** Quick picks shown above the search box (rivals of the console already chosen). */
    suggested?: PickerConsole[];
    onPick: (c: PickerConsole) => void;
    onClear: () => void;
}) {
    const s = SIDE[n];
    const a = n === 'a';
    return (
        <div className={`vs-slot-${n} relative min-w-0 flex flex-col min-h-[15rem] md:min-h-[19rem] p-5 md:p-6 text-white ${
            a ? 'pb-12 -mb-[14px] md:mb-0 md:pb-6 md:pr-14 md:-mr-5' : 'pt-12 -mt-[14px] md:mt-0 md:pt-6 md:pl-14 md:-ml-5 md:items-end md:text-right'
        }`}>
            <span aria-hidden="true" className={`vs-half vs-half-${n}`} />
            <div className={`relative flex items-center justify-between gap-3 w-full ${a ? '' : 'md:flex-row-reverse'}`}>
                <span className="font-pixel text-ds-label">{s.tag}</span>
                <span className="font-mono text-ds-caption text-white/75">{value ? 'Ready' : 'Waiting'}</span>
            </div>
            {value ? (
                <>
                    <div className="relative flex-1 w-full min-h-[8rem] my-4 flex items-center justify-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {value.image && <img src={value.image} alt="" className="max-h-40 md:max-h-48 max-w-[80%] object-contain" />}
                    </div>
                    <p className="relative text-ds-heading font-semibold">{value.label}</p>
                    <button type="button" onClick={onClear} className={`relative mt-2 ${a ? 'self-start' : 'self-start md:self-end'} font-mono text-ds-caption text-white/75 hover:text-white underline-offset-4 hover:underline transition-colors`}>
                        Change
                    </button>
                </>
            ) : (
                <div className="relative mt-auto mb-auto pt-6 w-full text-left [&_label]:text-white/80">
                    {suggested.length > 0 && (
                        <div className="mb-4">
                            <p className="mb-2 font-mono text-ds-caption text-white/80">Good matches</p>
                            <ul className="flex flex-col gap-2">
                                {suggested.map((c) => (
                                    <li key={c.slug}>
                                        <button type="button" onClick={() => onPick(c)}
                                            className="w-full flex items-center gap-3 px-3 py-2 border border-white/40 hover:bg-white hover:text-black text-left transition-colors">
                                            <span className="h-8 w-10 shrink-0 flex items-center justify-center" aria-hidden="true">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                {c.image && <img src={c.image} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />}
                                            </span>
                                            <span className="min-w-0 truncate text-ds-label">{c.label}</span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                    <DevicePicker consoles={others} onPick={onPick} label={a ? 'Pick the first handheld' : 'Pick the second handheld'} />
                </div>
            )}
        </div>
    );
}

export default function ArenaHub({ consoles, popular, first = null, suggested = [] }: {
    consoles: PickerConsole[];
    popular: { href: string; a: string; b: string }[];
    /** Set when the visitor arrives from a console page's "Compare in VS Mode". */
    first?: PickerConsole | null;
    /** Rivals for `first`, offered as one-tap picks in the empty second slot. */
    suggested?: PickerConsole[];
}) {
    const [one, setOne] = useState<PickerConsole | null>(first);
    const [two, setTwo] = useState<PickerConsole | null>(null);
    const [fight, setFight] = useState(false);
    const [sparks, setSparks] = useState(false);
    const [wipe, setWipe] = useState(false);
    // The visitor can switch the Fight animation off; the choice is remembered on this device.
    const [anim, setAnim] = useState(true);
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- saved choice is browser-only, read after mount
        try { if (localStorage.getItem('vs-anim') === 'off') setAnim(false); } catch {}
    }, []);
    const toggleAnim = (on: boolean) => {
        setAnim(on);
        try { localStorage.setItem('vs-anim', on ? 'on' : 'off'); } catch {}
    };
    const router = useRouter();
    const href = one && two ? `/arena/${pairKey(one.slug, two.slug)}` : null;
    /* The halves slam together and the colours fill the screen; the comparison page then
     * opens them back out (VsCurtain). Reduced motion, or the toggle off, goes straight there. */
    const go = (e: React.MouseEvent) => {
        // Which two consoles people put against each other (owner, 2026-12-06).
        if (one && two && !fight) { logEvent('vs_pick', { a: one.slug, b: two.slug, from: 'hub' }); setVia('vs'); rememberOrder(one.slug, two.slug); }
        if (!href || !anim || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        e.preventDefault();
        if (fight) return;
        setFight(true);
        router.prefetch(href);
        setTimeout(() => setSparks(true), 440);
        setTimeout(() => setWipe(true), 700);
        setTimeout(() => {
            try { sessionStorage.setItem(CURTAIN_KEY, '1'); } catch {}
            router.push(href);
        }, 1000);
    };
    const byslug = new Map(consoles.map((c) => [c.slug, c]));

    return (
        <main data-page="vs" className="w-full bg-surface-page text-fg pb-24">
            <div className="max-w-[1400px] mx-auto px-5 md:px-12">
                <header className="pt-8 md:pt-12 pb-6 md:pb-8">
                    <h1 className="font-pixel text-ds-display-sm md:text-ds-display text-fg">
                        VS{' '}
                        <span className="bg-gradient-to-r from-page to-page-2 bg-clip-text text-transparent">Mode</span>
                        <span aria-hidden="true" className="ds-cursor text-page-2">_</span>
                    </h1>
                    <p className="mt-3 max-w-[60ch] text-ds-body text-fg-secondary">
                        Pick any two of {consoles.length} handhelds and see where each one wins.
                    </p>
                </header>

                <div className={fight ? 'vs-fight' : ''}>
                    <div className="vs-row group relative grid grid-cols-1 auto-rows-fr md:grid-cols-2 items-stretch">
                        <Slot n="a" value={one} others={consoles.filter((c) => c.slug !== two?.slug)} onPick={setOne} onClear={() => setOne(null)} />
                        <Slot n="b" value={two} others={consoles.filter((c) => c.slug !== one?.slug)} onPick={setTwo} onClear={() => setTwo(null)}
                            suggested={one && one.slug === first?.slug ? suggested.filter((c) => c.slug !== one.slug) : []} />
                        <span aria-hidden="true" className="pointer-events-none absolute z-40 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                            <span className="vs-badge block bg-white text-black font-pixel text-ds-label md:text-ds-title px-2.5 py-2 md:px-3 md:py-2.5">VS</span>
                            {sparks && SPARKS.map((p, i) => (
                                <span key={i} className="vs-spark absolute left-1/2 top-1/2 h-2 w-2" style={{ background: p.c, ['--dx' as string]: p.dx, ['--dy' as string]: p.dy } as React.CSSProperties} />
                            ))}
                        </span>
                    </div>
                </div>
                {wipe && (
                    <div aria-hidden="true" className="fixed inset-0 z-[100] grid grid-rows-2 md:grid-rows-1 md:grid-cols-2 pointer-events-none">
                        <span className="vs-wipe-a block bg-blue-700 origin-top md:origin-left" />
                        <span className="vs-wipe-b block bg-red-700 origin-bottom md:origin-right" />
                        {/* The badge rides on top of the flood, so it never disappears under the colours;
                            the comparison page's curtain opens around the same badge. */}
                        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white text-black font-pixel text-ds-title px-3 py-2.5">VS</span>
                    </div>
                )}

                <div className="mt-4 flex">
                    {href ? (
                        <Link href={href} onClick={go} className="flex-1 min-w-0 flex items-center justify-center gap-3 px-5 py-4 bg-violet-600 hover:bg-violet-500 text-white transition-colors">
                            <span className="font-pixel text-ds-label">Fight</span>
                            <span className="font-mono text-ds-caption text-white/80 truncate">{one!.label} vs {two!.label}</span>
                            <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
                        </Link>
                    ) : (
                        <p className="flex-1 px-5 py-4 border border-dashed border-line-strong text-center font-mono text-ds-label text-fg-muted">Pick two to compare</p>
                    )}
                </div>
                <label className="mt-3 flex items-center justify-end gap-2 font-mono text-ds-caption text-fg-secondary cursor-pointer select-none">
                    <input type="checkbox" checked={anim} onChange={(e) => toggleAnim(e.target.checked)} className="accent-violet-500 w-4 h-4" />
                    Fight animation
                </label>

                {popular.length > 0 && (
                    <section className="mt-16 border-t border-line pt-10" aria-labelledby="popular">
                        <h2 id="popular" className="mb-6 font-pixel text-ds-title text-fg">Popular comparisons</h2>
                        <ul className="grid grid-cols-1 md:grid-cols-2 pl-px pt-px">
                            {popular.map((p) => {
                                const a = byslug.get(p.a), b = byslug.get(p.b);
                                if (!a || !b) return null;
                                return (
                                    <li key={p.href} className="-ml-px -mt-px">
                                        <Link href={p.href} className="group flex items-center gap-3 px-4 py-3 border border-line bg-surface-card hover:bg-surface-raised transition-colors">
                                            <span className="flex shrink-0 -space-x-1" aria-hidden="true">
                                                {[a, b].map((c) => (
                                                    <span key={c.slug} className="h-7 w-9 flex items-center justify-center">
                                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                                        {c.image && <img src={c.image} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />}
                                                    </span>
                                                ))}
                                            </span>
                                            <span className="min-w-0 flex-1 truncate text-ds-label text-fg">
                                                {a.label} <span className="font-mono text-ds-caption text-fg-muted mx-1">vs</span> {b.label}
                                            </span>
                                            <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" className="shrink-0 text-fg-muted group-hover:text-fg transition-colors" />
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                )}
            </div>
        </main>
    );
}
