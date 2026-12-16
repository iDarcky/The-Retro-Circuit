'use client';

import { useLayoutEffect, useState } from 'react';

/** Set by the VS Mode hub right before it opens a comparison after the Fight animation. */
export const CURTAIN_KEY = 'vs-curtain';

/* The second half of the Fight animation. The hub ends with blue and red filling the
 * screen; when the comparison page mounts it finds the flag and slides the two colours
 * back out (sideways on wide screens, up and down on phones), revealing the page.
 * Runs before paint, so the page never flashes between the two halves. */
export default function VsCurtain() {
    const [on, setOn] = useState(false);
    useLayoutEffect(() => {
        try {
            if (sessionStorage.getItem(CURTAIN_KEY) !== '1') return;
            sessionStorage.removeItem(CURTAIN_KEY);
        } catch { return; }
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- set before paint, from a sessionStorage flag
        setOn(true);
        const t = setTimeout(() => setOn(false), 700);
        return () => clearTimeout(t);
    }, []);
    if (!on) return null;
    return (
        <div aria-hidden="true" className="fixed inset-0 z-[100] grid grid-rows-2 md:grid-rows-1 md:grid-cols-2 pointer-events-none">
            <span className="vs-open-a block bg-blue-700" />
            <span className="vs-open-b block bg-red-700" />
            <span className="vs-open-badge absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white text-black font-pixel text-ds-title px-3 py-2.5">VS</span>
        </div>
    );
}
