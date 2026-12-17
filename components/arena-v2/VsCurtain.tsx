'use client';

import { useLayoutEffect, useState } from 'react';

/** Set by the VS Mode hub right before it opens a comparison after the Fight animation. */
export const CURTAIN_KEY = 'vs-curtain';

/* The second half of the Fight animation. The hub ends with blue and red filling the
 * screen; when the comparison page mounts it finds the flag and slides the two colours
 * back out (sideways on wide screens, up and down on phones), revealing the page.
 * Runs before paint, so the page never flashes between the two halves.
 * Once the curtain is gone the page scrolls down to `scrollTo` (the first section), so the
 * visitor lands on the comparison instead of the photos they just picked. */
export default function VsCurtain({ scrollTo }: { scrollTo?: string }) {
    const [on, setOn] = useState(false);
    useLayoutEffect(() => {
        try {
            if (sessionStorage.getItem(CURTAIN_KEY) !== '1') return;
            sessionStorage.removeItem(CURTAIN_KEY);
        } catch { return; }
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const scroll = () => document.getElementById(scrollTo ?? '')?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
        if (still) { const t = setTimeout(scroll, 50); return () => clearTimeout(t); }
        // eslint-disable-next-line react-hooks/set-state-in-effect -- set before paint, from a sessionStorage flag
        setOn(true);
        const t = setTimeout(() => setOn(false), 700);
        const s = setTimeout(scroll, 750);
        return () => { clearTimeout(t); clearTimeout(s); };
    }, [scrollTo]);
    if (!on) return null;
    return (
        <div aria-hidden="true" className="fixed inset-0 z-[100] grid grid-rows-2 md:grid-rows-1 md:grid-cols-2 pointer-events-none">
            <span className="vs-open-a block bg-blue-700" />
            <span className="vs-open-b block bg-red-700" />
            <span className="vs-open-badge absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white text-black font-pixel text-ds-title px-3 py-2.5">VS</span>
        </div>
    );
}
