'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { pairKey } from '../../lib/arena/indexable';
import DevicePicker, { type PickerConsole } from './DevicePicker';
import { DOT_GRID, SIDE } from './side';

/* /arena with nothing (or one side) picked, rebuilt on the design system (2026-11-29) in
 * the console page's language: pixel title, two player boxes with a coloured top line,
 * one violet action, then the comparisons people already make. */

function Slot({ n, value, others, onPick, onClear, hit }: {
    n: 'a' | 'b';
    value: PickerConsole | null;
    others: PickerConsole[];
    onPick: (c: PickerConsole) => void;
    onClear: () => void;
    /** Fight was pressed: rush toward the other box. */
    hit: boolean;
}) {
    const s = SIDE[n];
    const anim = hit
        ? (n === 'a'
            ? 'motion-safe:animate-[vsHitDown_650ms_cubic-bezier(.5,0,.3,1.4)_forwards] md:motion-safe:animate-[vsHitLeft_650ms_cubic-bezier(.5,0,.3,1.4)_forwards]'
            : 'motion-safe:animate-[vsHitUp_650ms_cubic-bezier(.5,0,.3,1.4)_forwards] md:motion-safe:animate-[vsHitRight_650ms_cubic-bezier(.5,0,.3,1.4)_forwards]')
        : '';
    return (
        <div className={`relative focus-within:z-20 border ${s.box} flex flex-col min-w-0 ${anim}`}>
            <div className={`${s.block} px-4 md:px-5 py-2.5 flex items-center justify-between gap-3`}>
                <span className="font-pixel text-ds-caption text-white">{s.name}</span>
                <span className="font-mono text-ds-caption text-white/80">{value ? 'Ready' : 'Waiting'}</span>
            </div>
            {value ? (
                <div className="p-4 md:p-5 flex-1 flex flex-col">
                    <div className={`h-32 md:h-40 ${s.block} flex items-center justify-center`} style={DOT_GRID}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {value.image && <img src={value.image} alt="" className="max-h-[80%] max-w-[80%] object-contain" />}
                    </div>
                    <p className="mt-4 text-ds-heading font-semibold text-fg">{value.label}</p>
                    <button type="button" onClick={onClear} className="mt-auto pt-3 self-start font-mono text-ds-caption text-fg-secondary hover:text-fg transition-colors">
                        Change
                    </button>
                </div>
            ) : (
                <div className="p-4 md:p-5 min-h-[14rem]">
                    <DevicePicker consoles={others} onPick={onPick} label={n === 'a' ? 'Pick the first handheld' : 'Pick the second handheld'} />
                </div>
            )}
        </div>
    );
}

export default function ArenaHub({ consoles, popular, first = null }: {
    consoles: PickerConsole[];
    popular: { href: string; a: string; b: string }[];
    /** Set when the visitor arrives from a console page's "Compare in VS Mode". */
    first?: PickerConsole | null;
}) {
    const [one, setOne] = useState<PickerConsole | null>(first);
    const [two, setTwo] = useState<PickerConsole | null>(null);
    const [fight, setFight] = useState(false);
    const router = useRouter();
    const href = one && two ? `/arena/${pairKey(one.slug, two.slug)}` : null;
    // The boxes collide, then the comparison opens. Reduced motion skips straight there.
    const go = (e: React.MouseEvent) => {
        if (!href || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        e.preventDefault();
        setFight(true);
        router.prefetch(href);
        setTimeout(() => router.push(href), 750);
    };
    const byslug = new Map(consoles.map((c) => [c.slug, c]));

    return (
        <main data-page="vs" className="w-full bg-surface-page text-fg pb-24">
            <div className="max-w-[1064px] mx-auto px-4 md:px-8">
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

                <div className="relative grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-6 items-stretch">
                    <Slot n="a" value={one} others={consoles.filter((c) => c.slug !== two?.slug)} onPick={setOne} onClear={() => setOne(null)} hit={fight} />
                    <Slot n="b" value={two} others={consoles.filter((c) => c.slug !== one?.slug)} onPick={setTwo} onClear={() => setTwo(null)} hit={fight} />
                    <span aria-hidden="true" className="pointer-events-none absolute z-30 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                        <span className={`block bg-fg text-surface-page font-pixel text-ds-label md:text-ds-title px-2.5 py-2 md:px-3 md:py-2.5 ${fight ? 'motion-safe:animate-[vsFlash_650ms_ease-out_forwards]' : ''}`}>VS</span>
                    </span>
                </div>

                {href ? (
                    <Link href={href} onClick={go} className="mt-4 flex items-center justify-center gap-3 px-5 py-4 bg-violet-600 hover:bg-violet-500 text-white transition-colors">
                        <span className="font-pixel text-ds-label">Fight</span>
                        <span className="font-mono text-ds-caption text-white/80 truncate">{one!.label} vs {two!.label}</span>
                        <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
                    </Link>
                ) : (
                    <p className="mt-4 px-5 py-4 border border-dashed border-line-strong text-center font-mono text-ds-label text-fg-muted">Pick two to compare</p>
                )}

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
