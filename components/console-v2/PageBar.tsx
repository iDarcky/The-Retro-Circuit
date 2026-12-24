'use client';

import { useEffect, useRef, useState } from 'react';
import ShopButtons from '../shop/ShopButtons';
import type { BuyTarget } from '../../lib/affiliate';
import type { Shot } from '../../lib/consoles/page-data';
import { CroppedPhoto } from './Photo';
import { COLUMN } from './Section';

export interface PageLink { id: string; label: string; short: string }

/**
 * The links to the parts of the page. Once the shops have scrolled away it also carries the
 * photo, name, price and shop buttons: on a computer inside the same bar, on a phone as a bar
 * of its own that covers the links.
 */
export default function PageBar({ links, shot, name, detail, version, shops, price }: {
    links: PageLink[];
    shot: Shot | null;
    name: string;
    detail: string | null;
    /** The chosen version, for the computer's bar only: a phone has no room for it. */
    version: string | null;
    shops: BuyTarget[];
    price: number | null;
}) {
    const mark = useRef<HTMLSpanElement>(null);
    const [past, setPast] = useState(false);

    useEffect(() => {
        const el = mark.current;
        if (!el) return;
        // The page scrolls inside MainLayout's [data-scroll-root], not in the window. The tall
        // bottom margin counts everything below as "in view", so a link that jumps straight
        // past the mark still reports it as gone.
        const watch = new IntersectionObserver(
            ([e]) => setPast(!e.isIntersecting),
            { root: el.closest('[data-scroll-root]'), rootMargin: '0px 0px 100000px 0px' },
        );
        watch.observe(el);
        return () => watch.disconnect();
    }, []);

    const show = `transition-opacity duration-200 motion-reduce:transition-none ${past ? 'opacity-100' : 'opacity-0 invisible'}`;
    const product = (
        <>
            {shot && (
                <span className="relative shrink-0 flex items-center justify-center w-11 h-11 lg:w-[52px]" aria-hidden="true">
                    <span className="relative overflow-hidden w-full max-h-11" style={{ aspectRatio: String(shot.meta?.ratio ?? 1), ...((shot.meta?.ratio ?? 1) < 1 ? { width: 'auto', height: '100%' } : {}) }}>
                        <CroppedPhoto url={shot.url} meta={shot.meta?.backdrop === 'white' ? { ...shot.meta, backdrop: 'scene' } : shot.meta} alt="" />
                    </span>
                </span>
            )}
            <span className="flex-1 min-w-0 leading-[1.25]">
                <span className="block text-[17px] lg:text-[18px] font-bold truncate">{name}</span>
                {(detail || version) && (
                    <span className="block text-[16px] lg:text-[17px] text-fg-secondary truncate">
                        {detail}{version && <span className="hidden lg:inline">{detail && ', '}{version}</span>}
                    </span>
                )}
            </span>
            <ShopButtons shops={shops} placement="console_sticky" product={name} price={price} tone="buy" size="bar" label="short" className="!gap-1.5 shrink-0 lg:ml-2" />
        </>
    );

    return (
        <>
            <div className="relative h-0"><span ref={mark} aria-hidden="true" className="absolute left-0 top-[60px] w-px h-px" /></div>

            <div className="lg:hidden sticky top-[var(--bar-top,0px)] z-30 h-0">
                <div aria-hidden={!past} className={`absolute inset-x-0 top-0 h-[60px] px-4 flex items-center gap-2.5 bg-surface-page border-b border-line ${show}`}>{product}</div>
            </div>

            <nav aria-label="On this page" className="lg:sticky lg:top-[var(--bar-top,0px)] lg:z-20 bg-surface-page border-y border-line font-semibold">
                <div className={`${COLUMN} lg:h-16 flex items-center justify-between gap-6`}>
                    <div className="flex flex-1 lg:flex-none justify-between lg:justify-start gap-3 lg:gap-7 whitespace-nowrap">
                        {links.map((l) => (
                            <a key={l.id} href={`#${l.id}`} className="py-[13px] lg:py-4 text-fg hover:underline underline-offset-8 decoration-2 decoration-link">
                                <span className="lg:hidden">{l.short}</span><span className="hidden lg:inline">{l.label}</span>
                            </a>
                        ))}
                    </div>
                    <div aria-hidden={!past} className={`hidden lg:flex items-center gap-3 min-w-0 ${show}`}>{product}</div>
                </div>
            </nav>
        </>
    );
}
