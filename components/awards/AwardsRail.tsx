'use client';

import { useEffect, useState } from 'react';

/**
 * Side rail (desktop) and a thin progress line for the awards page.
 * Marks the slide in view, and lets the arrow and page keys step one slide at a time.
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
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
        const onKey = (e: KeyboardEvent) => {
            if (!['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'].includes(e.key)) return;
            const t = e.target as HTMLElement | null;
            if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
            // The first slide whose top is less than half a screen above the scroll area's top is the one in view.
            const rootTop = root === document.documentElement ? 0 : root.getBoundingClientRect().top;
            const tops = els.map((el) => el.getBoundingClientRect().top - rootTop);
            let cur = tops.findIndex((top) => top > -root.clientHeight / 2);
            if (cur < 0) cur = els.length - 1;
            const next = /Down/.test(e.key) ? Math.min(cur + 1, els.length - 1) : Math.max(cur - 1, 0);
            if (next === cur) return;
            e.preventDefault();
            els[next].scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
        };
        onScroll();
        root.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('keydown', onKey);
        return () => {
            io.disconnect();
            root.removeEventListener('scroll', onScroll);
            window.removeEventListener('keydown', onKey);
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
