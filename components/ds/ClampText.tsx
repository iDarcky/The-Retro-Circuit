'use client';
import { useEffect, useRef, useState } from 'react';

/** Long text cut to a few lines with a "Read more" toggle. The button only appears when
 *  the text is actually cut, measured in the browser, so a short paragraph never gets a
 *  button that does nothing. The full text is always in the page, so search engines read it. */
export function ClampText({ text, lines = 3, className = '' }: { text: string; lines?: 2 | 3 | 4; className?: string }) {
    const ref = useRef<HTMLParagraphElement>(null);
    const [open, setOpen] = useState(false);
    const [cut, setCut] = useState(false);
    const clamp = { 2: 'line-clamp-2', 3: 'line-clamp-3', 4: 'line-clamp-4' }[lines];

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const measure = () => { if (!open) setCut(el.scrollHeight > el.clientHeight + 1); };
        measure();
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        return () => ro.disconnect();
    }, [open, text]);

    return (
        <div>
            <p ref={ref} className={`${className} ${open ? '' : clamp}`}>{text}</p>
            {(cut || open) && (
                <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="mt-2 font-mono text-ds-caption text-violet-400 hover:text-violet-300 transition-colors">
                    {open ? 'Show less' : 'Read more'}
                </button>
            )}
        </div>
    );
}
