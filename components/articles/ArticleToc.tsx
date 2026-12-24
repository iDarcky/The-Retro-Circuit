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

/* Computers: a list beside the text that stays in view, with the current section marked.
 * Phones: one line under the top of the page that opens and closes. */
export default function ArticleToc({ headings, variant }: { headings: Heading[]; variant: 'side' | 'inline' }) {
    const [ids] = useState(() => headings.map((h) => h.id));
    const active = useActive(ids);

    if (variant === 'inline') {
        return (
            <details className="group lg:hidden border-b border-line">
                <summary className="flex items-center justify-between gap-3 min-h-[60px] cursor-pointer text-[19px] font-bold">
                    On this page
                    <ChevronDown size={24} aria-hidden="true" className="text-link motion-safe:transition-transform group-open:rotate-180" />
                </summary>
                <nav aria-label="On this page" className="flex flex-col pb-3">
                    {headings.map((h) => (
                        <a
                            key={h.id}
                            href={`#${h.id}`}
                            onClick={(e) => (e.currentTarget.closest('details') as HTMLDetailsElement | null)?.removeAttribute('open')}
                            className="flex items-center min-h-[46px] py-1.5 leading-[1.35] text-link underline underline-offset-4 decoration-1"
                        >
                            {h.text}
                        </a>
                    ))}
                </nav>
            </details>
        );
    }

    return (
        <nav aria-label="On this page" className="hidden lg:flex sticky top-10 self-start flex-col">
            <span className="pb-2 text-[17px] text-fg-secondary">On this page</span>
            {headings.map((h) => {
                const on = h.id === active;
                return (
                    <a
                        key={h.id}
                        href={`#${h.id}`}
                        aria-current={on ? 'location' : undefined}
                        className={`border-l-4 pl-4 py-2 text-[17px] leading-[1.35] transition-colors ${on ? 'border-link text-fg font-bold' : 'border-line text-fg-secondary hover:text-fg'}`}
                    >
                        {h.text}
                    </a>
                );
            })}
        </nav>
    );
}
