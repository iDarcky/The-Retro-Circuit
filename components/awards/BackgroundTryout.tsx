'use client';

import { useEffect } from 'react';

/**
 * Preview helper while the owner picks a background (18 Dec): ?bg=b, ?bg=c or ?bg=d on the
 * awards page swaps the slide background (see the awards block in globals.css). No param keeps
 * the default dot matrix. Remove once a background is chosen.
 */
export function BackgroundTryout() {
    useEffect(() => {
        const bg = new URLSearchParams(window.location.search).get('bg');
        const root = document.querySelector<HTMLElement>('[data-awards]');
        if (root && bg && /^[a-d]$/.test(bg)) root.dataset.bg = bg;
    }, []);
    return null;
}
