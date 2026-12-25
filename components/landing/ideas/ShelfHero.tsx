'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { button, bandLink, WIDE } from '../../look/styles';
import { money } from '../../../lib/utils/money';
import type { Ideas } from './data';
import Pic from './Pic';

/** Idea A: the whole page opens as one glass shelf. */
export default function ShelfHero({ sets, total }: Pick<Ideas, 'sets' | 'total'>) {
    const [at, setAt] = useState(0);
    const rail = useRef<HTMLDivElement>(null);
    const set = sets[at];
    return (
        <header data-tone={set.tone} className="cp-band ih-a bg-band text-band-ink">
            <div className={`${WIDE} pt-7 lg:pt-12`}>
                <h1 className="font-extrabold tracking-[-0.045em] leading-[.95] text-[clamp(44px,13.4vw,72px)] lg:text-[clamp(72px,6.9vw,100px)]">Every handheld. <br className="lg:hidden" />Every spec.</h1>
                <div className="mt-4 lg:mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-x-10 gap-y-5">
                    <p className="text-[19px] lg:text-[22px] leading-[1.4] max-w-[44ch]">{total} retro gaming handhelds to look through, compare and keep on your own shelf.</p>
                    <div className="flex gap-3 shrink-0">
                        <Link href="/finder" className={`${button.main} !px-4 sm:!px-6 grow sm:grow-0`}>Find my handheld</Link>
                        <Link href="/consoles" className={`${button.bandLine} !px-4 sm:!px-6`}>See all</Link>
                    </div>
                </div>
            </div>
            <div className="mt-7 lg:mt-9 overflow-x-auto no-scrollbar">
                <div role="group" aria-label="What is on the shelf" className={`${WIDE} flex gap-2 w-max lg:w-auto`}>
                    {sets.map((s, i) => (
                        <button key={s.id} type="button" aria-pressed={i === at} onClick={() => { setAt(i); rail.current?.scrollTo({ left: 0 }); }}
                            className={`min-h-[48px] px-4 lg:px-5 font-bold text-[18px] whitespace-nowrap transition-colors ${i === at ? 'bg-band-ink text-band' : 'bg-white/45 hover:bg-white/80'}`}>{s.label}</button>
                    ))}
                </div>
            </div>
            <div ref={rail} className="ih-scroll overflow-x-auto no-scrollbar">
                <div className="ih-ledge">
                    <ul key={set.id} className={`ih-row ${WIDE}`}>
                        {set.items.map((d, i) => (
                            <li key={d.slug} style={{ ['--i' as string]: i }}>
                                <Link href={`/consoles/${d.slug}`} prefetch={false} className="ih-slot">
                                    <span className="ih-stand"><Pic item={d} eager={at === 0} /></span>
                                    <span className="ih-name"><b>{d.label}</b>{d.price && <span>{money(d.price)}</span>}</span>
                                </Link>
                            </li>
                        ))}
                        <li style={{ ['--i' as string]: set.items.length }}>
                            <Link href="/login?new=1" prefetch={false} className="ih-slot">
                                <span className="ih-stand"><svg viewBox="0 0 12 12" width="60" height="60" shapeRendering="crispEdges" aria-hidden="true" className="ih-plus"><path fill="var(--buy)" d="M5 1h2v4h4v2H7v4H5V7H1V5h4z" /></svg></span>
                                <span className="ih-name"><b>Add yours</b><span className={bandLink}>Make a shelf</span></span>
                            </Link>
                        </li>
                    </ul>
                    <span className="ih-glass" aria-hidden="true" />
                </div>
            </div>
        </header>
    );
}
