'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { pairKey } from '../../lib/arena/indexable';
import DevicePicker, { type PickerConsole } from './DevicePicker';
import { SIDE } from './side';

/* /arena with nothing (or one side) picked, rebuilt on the design system (2026-11-29) in
 * the console page's language: pixel title, two player boxes with a coloured top line,
 * one violet action, then the comparisons people already make. */

function Slot({ n, value, others, onPick, onClear }: {
    n: 'a' | 'b';
    value: PickerConsole | null;
    others: PickerConsole[];
    onPick: (c: PickerConsole) => void;
    onClear: () => void;
}) {
    const s = SIDE[n];
    return (
        <div className={`border border-line border-t-2 ${s.top} bg-surface-card p-4 md:p-6 min-h-[16rem] flex flex-col min-w-0`}>
            <div className="flex items-center justify-between gap-3">
                <span className={`font-pixel text-ds-caption ${s.text}`}>{s.tag}</span>
                {value && <span className={`font-mono text-ds-caption ${s.text}`}>Ready</span>}
            </div>
            {value ? (
                <div className="mt-4 flex-1 flex flex-col">
                    <div className="h-28 md:h-36 bg-surface-raised border border-line flex items-center justify-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {value.image && <img src={value.image} alt="" className="max-h-[80%] max-w-[80%] object-contain" />}
                    </div>
                    <p className="mt-4 text-ds-body font-semibold text-fg">{value.label}</p>
                    <button type="button" onClick={onClear} className="mt-auto pt-3 self-start font-mono text-ds-caption text-fg-muted hover:text-fg transition-colors">
                        Change
                    </button>
                </div>
            ) : (
                <div className="mt-4">
                    <DevicePicker consoles={others} onPick={onPick} label={n === 'a' ? 'Pick the first handheld' : 'Pick the second handheld'} />
                    <p className="mt-6 font-mono text-ds-caption text-fg-muted">Waiting for player {n === 'a' ? '1' : '2'}</p>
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
    const byslug = new Map(consoles.map((c) => [c.slug, c]));

    return (
        <main data-page="vs" className="w-full bg-surface-page text-fg pb-24">
            <div className="max-w-[1064px] mx-auto px-4 md:px-8">
                <header className="pt-10 md:pt-14 pb-8 text-center">
                    <h1 className="font-pixel text-ds-display-sm md:text-ds-display leading-tight">
                        VS{' '}
                        <span className="bg-gradient-to-r from-page to-page-2 bg-clip-text text-transparent">Mode</span>
                        <span aria-hidden="true" className="ds-cursor text-page-2">_</span>
                    </h1>
                    <p className="mt-4 mx-auto max-w-[52ch] text-ds-body-lg text-fg-secondary">
                        Pick any two of {consoles.length} handhelds and see where each one wins.
                    </p>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 md:gap-4 items-stretch">
                    <Slot n="a" value={one} others={consoles.filter((c) => c.slug !== two?.slug)} onPick={setOne} onClear={() => setOne(null)} />
                    <div className="flex items-center justify-center py-1">
                        <span className="font-pixel text-ds-title text-fg-muted">VS</span>
                    </div>
                    <Slot n="b" value={two} others={consoles.filter((c) => c.slug !== one?.slug)} onPick={setTwo} onClear={() => setTwo(null)} />
                </div>

                {one && two ? (
                    <Link href={`/arena/${pairKey(one.slug, two.slug)}`} className="mt-4 flex items-center justify-center gap-2 px-5 py-4 bg-violet-600 hover:bg-violet-500 text-white font-mono text-ds-label transition-colors">
                        Compare {one.label} and {two.label} <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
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
