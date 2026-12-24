'use client';

import { useEffect, useRef, useState } from 'react';
import { inlineLink } from './styles';

/** Long text cut to a few lines with a "Read more" toggle. The button only appears when
 *  the text is actually cut, measured in the browser, so a short paragraph never gets a
 *  button that does nothing. Anything close to four lines is simply shown. The full text is always in the page, so search engines read it. */
export default function ClampText({ text, className = '' }: { text: string; className?: string }) {
    const ref = useRef<HTMLParagraphElement>(null);
    const [open, setOpen] = useState(false);
    const [cut, setCut] = useState(false);
    const long = text.length > 330;

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const measure = () => { if (!open) setCut(el.scrollHeight > el.clientHeight + 1); };
        measure();
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        // The reading font can add a line without changing the height of a cut paragraph.
        document.fonts?.ready.then(measure);
        return () => ro.disconnect();
    }, [open, text]);

    return (
        <div>
            <p ref={ref} className={`${className} ${open || !long ? '' : 'line-clamp-4'}`}>{text}</p>
            {(cut || open) && (
                <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className={`${inlineLink} min-h-[44px] font-bold`}>
                    {open ? 'Read less' : 'Read more'}
                </button>
            )}
        </div>
    );
}
