'use client';

import { useRef, useState } from 'react';
import PlainLink from 'next/link';
import { Search } from 'lucide-react';
import Link from '../ui/HoverPrefetchLink';
import { useSearch } from '../ui/SearchContext';
import { bandLink, button, WIDE } from '../look/styles';
import { money } from '../../lib/utils/money';
import type { ShelfSet } from './home-types';
import Pic from './Pic';

const SIGN_UP = '/login?new=1';

/** The top of the homepage: what the site is, search and the Finder, then one glass shelf from edge
 *  to edge in a pixel world (owner's picks, 25 and 27 Dec 2026). A button swaps what stands on the
 *  shelf, the world, and the link to the matching list. Making a shelf of your own is the last place
 *  on a computer and a button on a phone, where that place would be off screen. Those links have no
 *  prefetch, because /login runs the proxy. */
export default function Shelf({ shelves, count }: { shelves: ShelfSet[]; count: number }) {
    const { openSearch } = useSearch();
    const [at, setAt] = useState(0);
    const rail = useRef<HTMLDivElement>(null);
    const shelf = shelves[at];
    return (
        <header data-tone={shelf.tone} data-scene={shelf.scene} className="cp-band hs text-band-ink">
            <div className={`${WIDE} pt-5 lg:pt-9`}>
                <h1 className="font-extrabold tracking-[-0.045em] leading-[.95] text-[clamp(37px,11.9vw,72px)] lg:text-[clamp(68px,6.9vw,100px)]">Every handheld. <br className="lg:hidden" />Every spec.</h1>
                <div className="mt-3 lg:mt-5 flex flex-col lg:flex-row lg:items-center justify-between gap-x-10 gap-y-4">
                    <p className="lg:text-[22px] leading-[1.4] max-w-[42ch]">Prices, specs and what each one can play, for {count} retro gaming handhelds.</p>
                    <div className="flex flex-col sm:flex-row gap-2.5 lg:gap-3 lg:shrink-0">
                        <button type="button" onClick={openSearch} className="hs-search"><Search size={22} strokeWidth={2.25} aria-hidden="true" /> Search a name or brand</button>
                        <Link href="/finder" className={button.main}>Find my handheld</Link>
                    </div>
                </div>
            </div>
            <div className={`${WIDE} mt-5 lg:mt-7 flex items-center justify-between gap-6`}>
                <div className="-mx-5 lg:mx-0 min-w-0 overflow-x-auto no-scrollbar">
                    <div role="group" aria-label="What is on the shelf" className="flex gap-2 w-max px-5 lg:px-0">
                        {shelves.map((s, i) => (
                            <button key={s.id} type="button" aria-pressed={i === at} onClick={() => { setAt(i); rail.current?.scrollTo({ left: 0 }); }} className="home-chip">{s.label}</button>
                        ))}
                    </div>
                </div>
                <Link href={shelf.list.href} className={`${bandLink} hidden lg:inline-block shrink-0 py-2 font-bold`}>{shelf.list.label}</Link>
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
                        <li className="hidden lg:block" style={{ ['--i' as string]: shelf.items.length }}>
                            <PlainLink href={SIGN_UP} prefetch={false} className="hs-slot">
                                <span className="hs-stand"><svg viewBox="0 0 12 12" width="60" height="60" shapeRendering="crispEdges" aria-hidden="true" className="hs-plus"><path fill="var(--band-ink)" d="M5 1h2v4h4v2H7v4H5V7H1V5h4z" /></svg></span>
                                <span className="hs-name"><b>Add yours</b><span className={bandLink}>Make a shelf</span></span>
                            </PlainLink>
                        </li>
                    </ul>
                    <span className="hs-glass" aria-hidden="true" />
                </div>
            </div>
            <div className={`${WIDE} lg:hidden pb-5 flex gap-2.5`}>
                <Link href={shelf.list.href} className="home-chip hs-next">{shelf.list.label}</Link>
                <PlainLink href={SIGN_UP} prefetch={false} className="home-chip hs-next">Make a shelf</PlainLink>
            </div>
        </header>
    );
}
