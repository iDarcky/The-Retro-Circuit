'use client';

import { useEffect, useState } from 'react';

/**
 * Side rail (desktop) and a thin progress line for the awards page.
 * Marks the slide in view; a click on a mark scrolls to that slide.
 */
export function AwardsRail({ slides }: { slides: { id: string; label: string; minor?: boolean }[] }) {
    const [active, setActive] = useState(slides[0]?.id);
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        const els = slides.map((s) => document.getElementById(s.id)).filter((e): e is HTMLElement => !!e);
        const io = new IntersectionObserver(
            (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
            { threshold: 0.45 },
        );
        els.forEach((el) => io.observe(el));

        // The site scrolls inside [data-scroll-root] (see MainLayout), not the window.
        const root = (document.querySelector('[data-scroll-root]') as HTMLElement | null) ?? document.documentElement;
        const onScroll = () => {
            const max = root.scrollHeight - root.clientHeight;
            setProgress(max > 0 ? root.scrollTop / max : 0);
        };
        onScroll();
        root.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            io.disconnect();
            root.removeEventListener('scroll', onScroll);
        };
    }, [slides]);

    return (
        <>
            <div aria-hidden="true" className="fixed left-0 right-0 bottom-0 z-40 h-[3px] pointer-events-none">
                <div className="h-full bg-page" style={{ width: `${progress * 100}%` }} />
            </div>
            <nav
                aria-label="Awards sections"
                className="hidden md:flex fixed right-3 top-1/2 -translate-y-1/2 z-40 flex-col gap-1.5"
            >
                {slides.map((s) => (
                    <a
                        key={s.id}
                        href={`#${s.id}`}
                        aria-label={s.label}
                        aria-current={active === s.id ? 'true' : undefined}
                        className={`block w-2.5 border ${s.minor ? 'h-[3px] my-[3px]' : 'h-2.5'} ${
                            active === s.id ? 'bg-page border-page' : 'bg-surface-page border-line-strong hover:border-page'
                        }`}
                    />
                ))}
            </nav>
        </>
    );
}
