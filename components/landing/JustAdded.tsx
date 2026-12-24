'use client';

import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from '../ui/HoverPrefetchLink';
import Tile from '../look/Tile';
import { h2, inlineLink, whole, WIDE } from '../look/styles';
import { money } from '../../lib/utils/money';
import type { HomeDevice } from './home-types';

const arrow = 'hidden md:inline-flex h-12 w-12 items-center justify-center bg-surface-raised hover:bg-line transition-colors';

/** The newest handhelds as a row of posters that runs off the right edge: swipe it, or use the
 *  arrows. Each poster is one block of the colour of its kind. */
export default function JustAdded({ devices, count }: { devices: HomeDevice[]; count: number }) {
    const rail = useRef<HTMLUListElement>(null);
    const move = (dir: 1 | -1) => {
        const el = rail.current;
        const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el?.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: smooth ? 'smooth' : 'auto' });
    };
    return (
        <section aria-labelledby="just-added" className="pt-14 lg:pt-24">
            <div className={`${WIDE} flex items-end justify-between gap-6`}>
                <div>
                    <h2 id="just-added" className={h2}>Just added</h2>
                    <p><Link href="/consoles" className={`${inlineLink} inline-block py-2.5`}>Browse all {count} handhelds</Link></p>
                </div>
                <div className="flex gap-2">
                    <button type="button" onClick={() => move(-1)} aria-label="Scroll back" className={arrow}><ChevronLeft size={26} aria-hidden="true" /></button>
                    <button type="button" onClick={() => move(1)} aria-label="Scroll on" className={arrow}><ChevronRight size={26} aria-hidden="true" /></button>
                </div>
            </div>
            <ul ref={rail} className="home-rail mt-5 lg:mt-7 flex gap-3 lg:gap-4 overflow-x-auto no-scrollbar snap-x snap-proximity">
                {devices.map((d) => (
                    <li key={d.slug} data-kind={d.kind ?? undefined} className="snap-start shrink-0 w-[236px] lg:w-[300px]">
                        <Link href={`/consoles/${d.slug}`} className="cp-band group flex flex-col h-full bg-band text-band-ink focus-visible:!outline-offset-[-6px]">
                            <Tile src={d.image} kind={d.kind} sizes="300px" pad="p-6 lg:p-9" className="aspect-square motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:-translate-y-1.5" />
                            <span className="px-4 lg:px-5 pb-4 lg:pb-5 leading-[1.25]">
                                <span className="block text-[20px] lg:text-[22px] font-extrabold tracking-[-0.01em] group-hover:underline underline-offset-4 decoration-2">{whole(d.label)}</span>
                                <span className="mt-1 block text-[17px] lg:text-[18px]">
                                    {[d.screenIn ? `${d.screenIn}" screen` : null, d.price ? money(d.price) : null].filter(Boolean).join(', ') || 'See the specs'}
                                </span>
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}
