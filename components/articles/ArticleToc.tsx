'use client';

import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';

type Heading = { id: string; text: string };

/* Which section the reader is in: the last heading that has scrolled past the top
 * (under the sticky header). Before the first heading, nothing is marked. */
function useActive(ids: string[]) {
    const [active, setActive] = useState<string | null>(null);
    useEffect(() => {
        let frame = 0;
        const check = () => {
            frame = 0;
            let current: string | null = null;
            for (const id of ids) {
                const el = document.getElementById(id);
                if (el && el.getBoundingClientRect().top <= 140) current = id;
            }
            setActive(current);
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(check);
        };
        check();
        // The layout scrolls an inner panel rather than the window, so listen in the capture
        // phase, which hears a scroll on any element.
        document.addEventListener('scroll', onScroll, { passive: true, capture: true });
        window.addEventListener('resize', onScroll);
        return () => {
            document.removeEventListener('scroll', onScroll, { capture: true });
            window.removeEventListener('resize', onScroll);
            if (frame) cancelAnimationFrame(frame);
        };
    }, [ids]);
    return active;
}

/* Desktop: a sticky list to the right of the text, the current section marked in the
 * page colour. Phones: a "Contents" box under the title that opens and closes. */
export default function ArticleToc({ headings, variant }: { headings: Heading[]; variant: 'side' | 'inline' }) {
    const [ids] = useState(() => headings.map((h) => h.id));
    const active = useActive(ids);

    if (variant === 'inline') {
        return (
            <details className="group lg:hidden mt-6 border border-line bg-surface-card">
                <summary className="flex items-center justify-between gap-3 px-4 py-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden font-mono text-ds-label text-fg-secondary">
                    Contents
                    <ChevronDown size={16} strokeWidth={1.5} aria-hidden="true" className="text-fg-muted motion-safe:transition-transform group-open:rotate-180" />
                </summary>
                <nav aria-label="Contents" className="flex flex-col border-t border-line py-1">
                    {headings.map((h) => (
                        <a
                            key={h.id}
                            href={`#${h.id}`}
                            onClick={(e) => (e.currentTarget.closest('details') as HTMLDetailsElement | null)?.removeAttribute('open')}
                            className={`px-4 py-2.5 text-ds-body border-l-2 ${h.id === active ? 'border-page text-fg' : 'border-transparent text-fg-secondary'}`}
                        >
                            {h.text}
                        </a>
                    ))}
                </nav>
            </details>
        );
    }

    return (
        <nav aria-label="Contents" className="hidden lg:flex sticky top-24 self-start flex-col border-l border-line">
            <span className="font-mono text-ds-caption text-fg-muted pl-3.5 pb-2">On this page</span>
            {headings.map((h) => {
                const on = h.id === active;
                return (
                    <a
                        key={h.id}
                        href={`#${h.id}`}
                        aria-current={on ? 'location' : undefined}
                        className={`-ml-px border-l-2 pl-3.5 py-1.5 text-[15px] leading-snug transition-colors ${
                            on ? 'border-page text-fg' : 'border-transparent text-fg-muted hover:text-fg'
                        }`}
                    >
                        {h.text}
                    </a>
                );
            })}
        </nav>
    );
}
