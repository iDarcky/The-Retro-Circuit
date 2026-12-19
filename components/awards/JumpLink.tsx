'use client';

import type { MouseEvent, ReactNode } from 'react';

/**
 * A link to a section of the awards page that scrolls there without adding a browser history
 * step. A plain `#anchor` link adds one, and Next.js ignores those steps on Back: after
 * opening a console from the page, Back changed the address but left the console on screen.
 * Ctrl/Cmd-click and middle-click still work like a normal link.
 */
export function JumpLink({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
    const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        const el = document.getElementById(to);
        if (!el) return;
        e.preventDefault();
        const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    };
    return (
        <a href={`#${to}`} onClick={onClick} className={className}>
            {children}
        </a>
    );
}
