'use client';

import { useEffect, useState } from 'react';
import { AWARDS_REPAINT } from './AwardsDPad';

type Place = { chapter: string; index: number; total: number; gold: boolean };

/**
 * The story bars, fixed under the top bar instead of scrolling with each slide. They show the
 * chapter of the award on screen and light the next bar as you move to the next award; they
 * fade out on slides that aren't awards (covers, the Golden D-Pad, the hall of fame).
 * Each award slide carries its place as data-chapter / data-index / data-total (see Slide).
 */
export function StoryProgress() {
    const [place, setPlace] = useState<Place | null>(null);

    useEffect(() => {
        const root = document.querySelector<HTMLElement>('[data-scroll-root]');
        if (!root) return;
        let raf = 0;
        const read = () => {
            raf = 0;
            const bar = document.querySelector('[data-awards-topbar]')?.getBoundingClientRect().bottom ?? 48;
            const view = root.getBoundingClientRect();
            // The slide covering the middle of the screen is the one being read.
            const mid = bar + (view.bottom - bar) / 2;
            const el = Array.from(document.querySelectorAll<HTMLElement>('[data-awards-slide]')).find((s) => {
                const r = s.getBoundingClientRect();
                return r.top <= mid && r.bottom > mid;
            });
            const chapter = el?.dataset.chapter;
            setPlace((prev) => {
                if (!el || !chapter) return prev && null;
                const next = { chapter, index: Number(el.dataset.index), total: Number(el.dataset.total), gold: el.classList.contains('awards-gold') };
                return prev && prev.chapter === next.chapter && prev.index === next.index && prev.gold === next.gold ? prev : next;
            });
        };
        const onScroll = () => {
            if (!raf) raf = requestAnimationFrame(read);
        };
        read();
        root.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        window.addEventListener(AWARDS_REPAINT, onScroll);
        return () => {
            window.removeEventListener(AWARDS_REPAINT, onScroll);
            cancelAnimationFrame(raf);
            root.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
        };
    }, []);

    // Keep the last place while fading out, so the bars don't empty before they disappear.
    const [last, setLast] = useState<Place | null>(null);
    if (place && place !== last) setLast(place);
    const shown = place ?? last;

    return (
        <div
            aria-hidden
            className={`fixed left-0 right-0 top-12 z-40 pointer-events-none transition-opacity duration-300 motion-reduce:transition-none ${
                place ? 'opacity-100' : 'opacity-0'
            }`}
        >
            <div className="w-full max-w-[1320px] mx-auto px-4 md:px-10 pt-5 md:pt-6">
                {shown && (
                    <>
                        <div className="flex gap-1">
                            {Array.from({ length: shown.total }, (_, i) => (
                                <span key={i} className={`relative h-[3px] flex-1 overflow-hidden ${shown.gold ? 'bg-[rgba(10,10,12,0.2)]' : 'bg-line-strong'}`}>
                                    <span
                                        className={`absolute inset-y-0 left-0 ${
                                            i < shown.index ? `w-full ${shown.gold ? 'bg-[rgba(10,10,12,0.55)]' : 'bg-fg-secondary'}` : i === shown.index ? `w-full ${shown.gold ? 'bg-surface-page' : 'bg-page'}` : 'w-0'
                                        } ${
                                            i === shown.index ? 'motion-safe:animate-[awards-fill_0.45s_ease-out_both]' : ''
                                        }`}
                                        // Restart the fill each time this bar becomes the lit one.
                                        key={i === shown.index ? `lit-${shown.chapter}-${shown.index}` : 'bar'}
                                    />
                                </span>
                            ))}
                        </div>
                        <p className={`m-0 mt-3 font-mono text-ds-caption ${shown.gold ? 'text-[rgba(10,10,12,0.7)]' : 'text-fg-muted'}`}>
                            {shown.chapter} · {String(shown.index + 1).padStart(2, '0')} / {String(shown.total).padStart(2, '0')}
                        </p>
                    </>
                )}
            </div>
        </div>
    );
}
