'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { button, WIDE } from '../../look/styles';
import { money } from '../../../lib/utils/money';
import type { Ideas } from './data';
import Pic from './Pic';

/** Idea B: one handheld at a time, as big as the screen allows. */
export default function StarHero({ stars, total }: Pick<Ideas, 'stars' | 'total'>) {
    const [at, setAt] = useState(0);
    const x = useRef<number | null>(null);
    const n = stars.length, d = stars[at];
    const go = (by: number) => setAt((i) => (i + by + n) % n);
    const facts = [d.price && ['Price', money(d.price)], d.screen && ['Screen', `${d.screen}"`], d.chip && ['Chip', d.chip]].filter(Boolean) as [string, string][];
    return (
        <header data-kind={d.kind} className="cp-band ih-b bg-band text-band-ink overflow-hidden">
            <div className={`${WIDE} pt-5 lg:pt-8 pb-7 lg:pb-10`}
                onTouchStart={(e) => { x.current = e.touches[0].clientX; }}
                onTouchEnd={(e) => { if (x.current === null) return; const dx = e.changedTouches[0].clientX - x.current; if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1); x.current = null; }}>
                <h1 className="text-[20px] lg:text-[24px] font-bold leading-[1.3]">Every handheld. Every spec. <span className="font-normal">{total} of them, side by side.</span></h1>
                <div key={d.slug} className="ih-star">
                    <p className="ih-big" style={{ ['--n' as string]: Math.max(d.label.replace(`${d.brand} `, '').length, 5) }}><span className="block text-[22px] lg:text-[30px] tracking-normal font-bold leading-[1.2] mb-1 lg:mb-2">{d.brand}</span>{d.label.replace(`${d.brand} `, '')}</p>
                    <Link href={`/consoles/${d.slug}`} prefetch={false} aria-label={`See the ${d.name}`} className="ih-photo"><Pic item={d} eager /></Link>
                </div>
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-x-10 gap-y-6">
                    <dl className="flex gap-7 lg:gap-12">
                        {facts.map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-[17px]">{k}</dt><dd className="text-[23px] lg:text-[34px] leading-[1.15] font-extrabold tracking-[-0.02em]">{v}</dd></div>)}
                    </dl>
                    <div className="flex gap-3">
                        <Link href={`/consoles/${d.slug}`} prefetch={false} className={`${button.band} !px-4 sm:!px-6`}>See the specs</Link>
                        <Link href="/finder" className={`${button.main} !px-4 sm:!px-6 grow lg:grow-0`}>Find mine</Link>
                    </div>
                </div>
                <div className="mt-7 lg:mt-9 flex items-center gap-2">
                    <button type="button" aria-label="Previous" onClick={() => go(-1)} className="ih-arrow"><ChevronLeft aria-hidden="true" /></button>
                    <div className="flex grow gap-2 min-w-0">
                        {stars.map((s, i) => (
                            <button key={s.slug} type="button" aria-label={s.name} aria-pressed={i === at} data-kind={s.kind} onClick={() => setAt(i)} className="ih-thumb" style={{ ['--size' as string]: 'clamp(24px, 4.2vw, 62px)' }}><Pic item={s} /></button>
                        ))}
                    </div>
                    <button type="button" aria-label="Next" onClick={() => go(1)} className="ih-arrow"><ChevronRight aria-hidden="true" /></button>
                </div>
            </div>
        </header>
    );
}
