'use client';

import { useState } from 'react';
import Link from '../ui/HoverPrefetchLink';
import { button, whole } from '../look/styles';
import type { PickerConsole } from './DevicePicker';

/** Two handhelds facing each other on the blue and red halves. */
export function PairPicture({ a, b, className = 'w-[132px] h-[76px]' }: { a: string | null; b: string | null; className?: string }) {
    return (
        <span aria-hidden="true" className={`vs-wide vs-thumb relative shrink-0 grid grid-cols-2 ${className}`}>
            {([['a', a], ['b', b]] as const).map(([side, image]) => (
                <span key={side} data-side={side} className="relative flex items-center justify-center p-2">
                    <span className={`vs-half vs-half-${side}`} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {image && <img src={image} alt="" loading="lazy" decoding="async" className="relative max-h-full max-w-full object-contain" />}
                </span>
            ))}
        </span>
    );
}

/** Links to ready-made comparisons. Past `first` they wait behind one button; the links are in the
 *  page either way, for search engines and for find-in-page. */
export default function PairList({ pairs, consoles, first = 12 }: {
    pairs: { href: string; a: string; b: string }[];
    consoles: PickerConsole[];
    first?: number;
}) {
    const [all, setAll] = useState(false);
    const bySlug = new Map(consoles.map((c) => [c.slug, c]));
    const shown = pairs.filter((p) => bySlug.has(p.a) && bySlug.has(p.b));
    return (
        <>
            <ul className="grid grid-cols-1 md:grid-cols-2 pl-px pt-px">
                {shown.map((p, i) => {
                    const a = bySlug.get(p.a)!, b = bySlug.get(p.b)!;
                    return (
                        <li key={p.href} className={`-ml-px -mt-px ${!all && i >= first ? 'hidden' : ''}`}>
                            <Link href={p.href} className="group flex items-center gap-4 lg:gap-5 h-full pr-4 border border-line hover:border-fg-secondary hover:relative hover:z-10 text-fg transition-colors">
                                <PairPicture a={a.image} b={b.image} className="w-[124px] lg:w-[140px] h-full min-h-[84px]" />
                                <span className="py-2.5 min-w-0 text-[18px] leading-[1.3] group-hover:underline underline-offset-4 decoration-1">
                                    <span className="block font-bold">{whole(a.label)}</span>
                                    <span className="block"><span className="text-fg-secondary">vs</span> <span className="font-bold">{whole(b.label)}</span></span>
                                </span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
            {!all && shown.length > first && (
                <button type="button" onClick={() => setAll(true)} className={`${button.line} mt-5 w-full sm:w-auto`}>Show all {shown.length} comparisons</button>
            )}
        </>
    );
}
