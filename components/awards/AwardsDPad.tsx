'use client';

import { useEffect, useState } from 'react';

/** Fired by the d-pad's middle button: the slide with this id reveals its winner. */
export const REVEAL_SLIDE = 'awards:reveal';

/** A slide changed colour (the Golden D-Pad turning gold): the fixed story bar re-reads it. */
export const AWARDS_REPAINT = 'awards:repaint';

function slides(): HTMLElement[] {
    return Array.from(document.querySelectorAll<HTMLElement>('[data-awards-slide]'));
}

function root(): HTMLElement {
    // The site scrolls inside [data-scroll-root] (see MainLayout), not the window.
    return (document.querySelector('[data-scroll-root]') as HTMLElement | null) ?? document.documentElement;
}

/** Height of the sticky top bar as drawn. Measured, not assumed: wide screens zoom the page. */
function barHeight(): number {
    return document.querySelector('[data-awards-topbar]')?.getBoundingClientRect().height ?? 48;
}

/**
 * The slide whose top is nearest the bottom of the top bar. Everything is measured with
 * getBoundingClientRect so zoomed pages (wide screens, Firefox) use one set of units.
 */
function currentIndex(): number {
    const top = root().getBoundingClientRect().top + barHeight();
    let best = 0;
    let bestGap = Infinity;
    slides().forEach((el, i) => {
        const gap = Math.abs(el.getBoundingClientRect().top - top);
        if (gap < bestGap) {
            best = i;
            bestGap = gap;
        }
    });
    return best;
}

/** Snapping is on here (AwardsScrollFlow). Off at the free-scrolling end of the page. */
function snapping(): boolean {
    return root().dataset.snap === 'on';
}

function go(step: number) {
    const all = slides();
    const i = currentIndex();
    // Moving forward from an award that hasn't been revealed yet reveals it first.
    const here = all[i];
    if (step > 0 && here?.dataset.unrevealed === 'true') {
        window.dispatchEvent(new CustomEvent(REVEAL_SLIDE, { detail: here.id }));
        return;
    }
    // Partway down a slide (coming back up from the free-scrolling end): line it up first.
    const partway = (here?.getBoundingClientRect().top ?? 0) < root().getBoundingClientRect().top + barHeight() - 4;
    const target = step < 0 && partway ? i : i + step;
    const next = all[Math.min(all.length - 1, Math.max(0, target))];
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    next?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
}

function reveal() {
    const el = slides()[currentIndex()];
    if (el) window.dispatchEvent(new CustomEvent(REVEAL_SLIDE, { detail: el.id }));
}

type Dir = 'up' | 'down' | 'left' | 'right' | 'mid';

/** Keyboard to d-pad: arrows and page keys move, Enter or Space reveals. */
const KEYS: Record<string, Dir> = {
    ArrowUp: 'up',
    PageUp: 'up',
    ArrowLeft: 'left',
    ArrowDown: 'down',
    PageDown: 'down',
    ArrowRight: 'right',
    Enter: 'mid',
    ' ': 'mid',
};

/**
 * A pixel d-pad in the bottom right corner: up and left go back a slide, down and right go
 * forward, the middle button reveals the winner on the slide in view. The keyboard drives the
 * same pad (arrows, Page Up/Down, Enter or Space) and lights the button it pressed.
 * Plus a thin progress line.
 */
export function AwardsDPad() {
    const [progress, setProgress] = useState(0);
    const [lit, setLit] = useState<Dir | null>(null);

    useEffect(() => {
        const r = root();
        const onScroll = () => {
            const max = r.scrollHeight - r.clientHeight;
            setProgress(max > 0 ? r.scrollTop / max : 0);
        };
        onScroll();
        r.addEventListener('scroll', onScroll, { passive: true });
        return () => r.removeEventListener('scroll', onScroll);
    }, []);

    // Mouse wheel and trackpad: one slide per gesture. Without this, a single flick (and the
    // trackpad's momentum after it) carries the snap through several slides at once.
    useEffect(() => {
        const r = root();
        let locked = false;
        let until = 0; // the smooth scroll to the next slide takes about this long
        let quiet: ReturnType<typeof setTimeout> | undefined;
        const onWheel = (e: WheelEvent) => {
            if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return; // pinch-zoom, sideways
            const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1); // Firefox/Zen wheels count lines
            if (document.querySelector('[role="dialog"]')) return; // the sheet scrolls on its own
            if (!snapping() && Date.now() >= until) return; // the free-scrolling end of the page
            const dir = dy > 0 ? 1 : -1;
            // A slide taller than the screen (phone, hall of fame) scrolls normally until its edge.
            const cur = slides()[currentIndex()];
            const view = r.getBoundingClientRect();
            const bar = barHeight();
            const box = cur?.getBoundingClientRect();
            if (box && box.height > view.height - bar + 8 && Date.now() >= until) {
                if (dir > 0 && box.bottom > view.bottom + 4) return;
                if (dir < 0 && box.top < view.top + bar - 4) return;
            }
            e.preventDefault();
            // Stay locked while wheel events keep coming (momentum), then wait for a new gesture.
            clearTimeout(quiet);
            quiet = setTimeout(() => (locked = false), 220);
            if (locked || Date.now() < until || Math.abs(dy) < 4) return;
            locked = true;
            until = Date.now() + 650;
            go(dir);
        };
        r.addEventListener('wheel', onWheel, { passive: false });
        return () => {
            r.removeEventListener('wheel', onWheel);
            clearTimeout(quiet);
        };
    }, []);

    // Phones: the first swipe up on an award that hasn't been revealed shows the winner instead of
    // moving on; the next swipe moves on (same rule as the wheel and arrow keys). The direction is
    // read on the gesture's first move, because once the browser starts scrolling it can't be stopped.
    useEffect(() => {
        const r = root();
        let startY = 0;
        let decided = false;
        let holding: HTMLElement | null = null;
        const onStart = (e: TouchEvent) => {
            startY = e.touches[0]?.clientY ?? 0;
            decided = false;
            holding = null;
        };
        const onMove = (e: TouchEvent) => {
            if (holding) {
                if (e.cancelable) e.preventDefault();
                return;
            }
            if (decided || e.touches.length !== 1) return;
            const dy = (e.touches[0]?.clientY ?? startY) - startY;
            if (Math.abs(dy) < 2) return;
            decided = true;
            if (dy > 0 || document.querySelector('[role="dialog"]')) return; // going back, or the sheet is open
            const cur = slides()[currentIndex()];
            if (cur?.dataset.unrevealed !== 'true') return;
            const box = cur.getBoundingClientRect();
            const top = r.getBoundingClientRect().top + barHeight();
            if (Math.abs(box.top - top) > 6) return; // only when the slide sits snapped on screen
            holding = cur;
            if (e.cancelable) e.preventDefault();
        };
        const onEnd = () => {
            if (holding) window.dispatchEvent(new CustomEvent(REVEAL_SLIDE, { detail: holding.id }));
            holding = null;
        };
        r.addEventListener('touchstart', onStart, { passive: true });
        r.addEventListener('touchmove', onMove, { passive: false });
        r.addEventListener('touchend', onEnd);
        r.addEventListener('touchcancel', onEnd);
        return () => {
            r.removeEventListener('touchstart', onStart);
            r.removeEventListener('touchmove', onMove);
            r.removeEventListener('touchend', onEnd);
            r.removeEventListener('touchcancel', onEnd);
        };
    }, []);

    useEffect(() => {
        const press = (dir: Dir) => {
            if (dir === 'mid') reveal();
            else go(dir === 'up' || dir === 'left' ? -1 : 1);
        };
        const onKey = (e: KeyboardEvent) => {
            const dir = KEYS[e.key];
            if (!dir || e.metaKey || e.ctrlKey || e.altKey) return;
            // Leave the keys alone while the "Why it won" sheet is open or a field has focus.
            if (document.querySelector('[role="dialog"]')) return;
            const t = e.target as HTMLElement | null;
            if (t?.closest('input, textarea, select, [contenteditable="true"]')) return;
            // Enter and Space on a focused link or button keep doing what they normally do.
            if (dir === 'mid' && t?.closest('a, button') && !t.closest('[data-dpad]')) return;
            // At the free-scrolling end, up and down keys (and Space) scroll the page as usual.
            if (!snapping() && (dir === 'up' || dir === 'down' || e.key === ' ')) return;
            e.preventDefault();
            setLit(dir);
            if (!e.repeat) press(dir);
        };
        const onUp = () => setLit(null);
        window.addEventListener('keydown', onKey);
        window.addEventListener('keyup', onUp);
        return () => {
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('keyup', onUp);
        };
    }, []);

    const pad = (d: Dir) =>
        `grid place-items-center border border-line-strong hover:bg-fg hover:text-surface-page active:bg-page active:text-surface-page ${
            lit === d ? 'bg-page text-surface-page' : 'bg-surface-raised text-fg'
        }`;
    const arrow = (d: string) => (
        <svg viewBox="0 0 8 8" className="w-2.5 h-2.5" shapeRendering="crispEdges" aria-hidden>
            <path d={d} fill="currentColor" />
        </svg>
    );

    return (
        <>
            <div aria-hidden="true" className="fixed left-0 right-0 bottom-0 z-40 h-[3px] pointer-events-none">
                <div className="h-full bg-page" style={{ width: `${progress * 100}%` }} />
            </div>
            <nav data-dpad aria-label="Move through the awards" className="hidden md:grid [@media(max-height:720px)]:hidden fixed right-5 bottom-5 z-40 grid-cols-3 grid-rows-3 w-[96px] h-[96px]">
                <button type="button" onClick={() => go(-1)} aria-label="Previous" className={`${pad('up')} col-start-2 row-start-1 -mb-px`}>
                    {arrow('M3 1h2v1h1v1h1v1H5v3H3V4H1V3h1V2h1z')}
                </button>
                <button type="button" onClick={() => go(-1)} aria-label="Previous" className={`${pad('left')} col-start-1 row-start-2 -mr-px`}>
                    {arrow('M1 3h1V2h1V1h1v2h3v2H4v2H3V6H2V5H1z')}
                </button>
                <button type="button" onClick={reveal} aria-label="Reveal the winner" className={`${pad('mid')} col-start-2 row-start-2 relative z-10`}>
                    <span className="w-2 h-2 bg-page" aria-hidden />
                </button>
                <button type="button" onClick={() => go(1)} aria-label="Next" className={`${pad('right')} col-start-3 row-start-2 -ml-px`}>
                    {arrow('M7 3H6V2H5V1H4v2H1v2h3v2h1V6h1V5h1z')}
                </button>
                <button type="button" onClick={() => go(1)} aria-label="Next" className={`${pad('down')} col-start-2 row-start-3 -mt-px`}>
                    {arrow('M3 7h2V6h1V5h1V4H5V1H3v3H1v1h1v1h1z')}
                </button>
            </nav>
        </>
    );
}
