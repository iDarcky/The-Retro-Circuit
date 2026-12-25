'use client';

import { useRef, useState } from 'react';
import PlainLink from 'next/link';
import Link from '../ui/HoverPrefetchLink';
import { bandLink, button, WIDE } from '../look/styles';
import { money } from '../../lib/utils/money';
import type { ShelfSet } from './home-types';
import Pic from './Pic';

/** The top of the homepage: one glass shelf from edge to edge (owner's pick, 25 Dec 2026). A button
 *  swaps what stands on it and the colour of the page; the last place is yours, the way into
 *  profiles. That link has no prefetch, because /login runs the proxy. */
export default function Shelf({ shelves, count }: { shelves: ShelfSet[]; count: number }) {
    const [at, setAt] = useState(0);
    const rail = useRef<HTMLDivElement>(null);
    const shelf = shelves[at];
    return (
        <header data-shelf={shelf.id} data-tone={shelf.tone} className="cp-band hs bg-band text-band-ink">
            <div className={`${WIDE} pt-7 lg:pt-12`}>
                <h1 className="font-extrabold tracking-[-0.045em] leading-[.95] text-[clamp(40px,13.4vw,72px)] lg:text-[clamp(68px,6.9vw,100px)]">Every handheld. <br className="lg:hidden" />Every spec.</h1>
                <div className="mt-4 lg:mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-x-10 gap-y-5">
                    <p className="text-[19px] lg:text-[22px] leading-[1.4] max-w-[44ch]">{count} retro gaming handhelds to look through, compare and keep on your own shelf.</p>
                    <div className="flex gap-3 shrink-0">
                        <Link href="/finder" className={`${button.main} !px-4 sm:!px-6 grow sm:grow-0`}>Find my handheld</Link>
                        <Link href="/consoles" className={`${button.bandLine} !px-4 sm:!px-6`}>See all</Link>
                    </div>
                </div>
            </div>
            <div className="mt-7 lg:mt-9 overflow-x-auto no-scrollbar">
                <div role="group" aria-label="What is on the shelf" className={`${WIDE} !mx-0 lg:!mx-auto flex gap-2 w-max lg:w-auto`}>
                    {shelves.map((s, i) => (
                        <button key={s.id} type="button" aria-pressed={i === at} onClick={() => { setAt(i); rail.current?.scrollTo({ left: 0 }); }} className="home-chip">{s.label}</button>
                    ))}
                </div>
            </div>
            <div ref={rail} className="overflow-x-auto no-scrollbar">
                <div className="hs-ledge">
                    <ul key={shelf.id} className={`hs-row ${WIDE}`}>
                        {shelf.items.map((d, i) => (
                            <li key={d.slug} style={{ ['--i' as string]: i }}>
                                <Link href={`/consoles/${d.slug}`} className="hs-slot">
                                    <span className="hs-stand"><Pic item={d} eager /></span>
                                    <span className="hs-name"><b>{d.label}</b>{d.price && <span>{money(d.price)}</span>}</span>
                                </Link>
                            </li>
                        ))}
                        <li style={{ ['--i' as string]: shelf.items.length }}>
                            <PlainLink href="/login?new=1" prefetch={false} className="hs-slot">
                                <span className="hs-stand"><svg viewBox="0 0 12 12" width="60" height="60" shapeRendering="crispEdges" aria-hidden="true" className="hs-plus"><path fill="var(--buy)" d="M5 1h2v4h4v2H7v4H5V7H1V5h4z" /></svg></span>
                                <span className="hs-name"><b>Add yours</b><span className={bandLink}>Make a shelf</span></span>
                            </PlainLink>
                        </li>
                    </ul>
                    <span className="hs-glass" aria-hidden="true" />
                </div>
            </div>
        </header>
    );
}
