'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from '../ui/HoverPrefetchLink';
import { Search } from 'lucide-react';
import { field, whole } from '../look/styles';
import { labelText } from '../look/controls';

export interface PickerConsole {
    slug: string;
    label: string;
    image: string | null;
}

/** The small photo in front of a name in a list, on the colour of its side. */
export function PickPicture({ image }: { image: string | null }) {
    return (
        <span className="self-stretch w-[72px] min-h-[54px] shrink-0 flex items-center justify-center p-1.5 bg-band" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {image && <img src={image} alt="" loading="lazy" className="max-h-[42px] max-w-full object-contain" />}
        </span>
    );
}

/** Type to filter the catalogue. Results float over the page, so opening the list never
 *  pushes the layout around; every result is a plain link or button. */
export default function DevicePicker({ consoles, hrefFor, onPick, label, autoFocus, onBand = false }: {
    consoles: PickerConsole[];
    hrefFor?: (slug: string) => string;
    onPick?: (c: PickerConsole) => void;
    label: string;
    autoFocus?: boolean;
    /** Standing on a coloured half instead of the dark page. */
    onBand?: boolean;
}) {
    const [q, setQ] = useState('');
    const [open, setOpen] = useState(!!autoFocus);
    const root = useRef<HTMLDivElement>(null);
    const listId = useId();
    const hits = useMemo(() => {
        const words = q.toLowerCase().split(/\s+/).filter(Boolean);
        return consoles.filter((c) => words.every((w) => c.label.toLowerCase().includes(w)));
    }, [consoles, q]);

    /* Keep the list above the phone's floating bottom nav and the keyboard: measure the room
     * left under the input and cap the list to it (never under 11rem, never over 21rem). */
    const [maxH, setMaxH] = useState<number | null>(null);
    const fit = useCallback(() => {
        const el = root.current?.querySelector('input');
        if (!el) return;
        const navGap = window.innerWidth < 768 ? 104 : 16; // bottom nav (56px) + its 24px offset + air
        const room = (window.visualViewport?.height ?? window.innerHeight) - el.getBoundingClientRect().bottom - navGap;
        setMaxH(Math.max(176, Math.min(336, Math.floor(room))));
    }, []);
    useEffect(() => {
        if (!open) return;
        // On phones, bring the input up near the top first so the list has room to open.
        if (window.innerWidth < 768) root.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
        const t = setTimeout(fit, 350);
        fit();
        window.visualViewport?.addEventListener('resize', fit);
        window.addEventListener('scroll', fit, { passive: true });
        return () => { clearTimeout(t); window.visualViewport?.removeEventListener('resize', fit); window.removeEventListener('scroll', fit); };
    }, [open, fit]);

    // Close when a click or focus lands outside, or on Escape.
    useEffect(() => {
        if (!open) return;
        const away = (e: Event) => { if (root.current && !root.current.contains(e.target as Node)) setOpen(false); };
        const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('pointerdown', away);
        document.addEventListener('focusin', away);
        document.addEventListener('keydown', esc);
        return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('focusin', away); document.removeEventListener('keydown', esc); };
    }, [open]);

    const item = 'w-full flex items-center gap-3.5 pr-4 text-left text-[18px] leading-[1.25] text-fg hover:bg-surface-raised focus-visible:bg-surface-raised focus-visible:!outline-offset-[-3px] transition-colors';
    const box = onBand
        ? 'w-full h-[56px] pl-12 pr-4 bg-transparent border-2 border-band-ink text-[18px] text-band-ink placeholder:text-band-soft'
        : `${field} pl-12`;

    return (
        <div ref={root} className="relative scroll-mt-20">
            <label htmlFor={`${listId}-q`} className={`block mb-1.5 ${onBand ? 'text-[18px] leading-[1.35] font-bold text-band-ink' : labelText}`}>{label}</label>
            <div className="relative">
                <Search size={20} strokeWidth={2} className={`absolute left-4 top-1/2 -translate-y-1/2 ${onBand ? 'text-band-ink' : 'text-fg-secondary'}`} aria-hidden />
                <input
                    id={`${listId}-q`}
                    value={q}
                    onChange={(e) => { setQ(e.target.value); setOpen(true); }}
                    onFocus={() => setOpen(true)}
                    placeholder="Search handhelds"
                    autoFocus={autoFocus}
                    autoComplete="off"
                    data-form-type="other"
                    data-lpignore="true"
                    data-1p-ignore=""
                    role="combobox"
                    aria-expanded={open}
                    aria-controls={listId}
                    className={box}
                />
            </div>
            {open && (
                <ul id={listId} style={maxH ? { maxHeight: maxH } : undefined} className="absolute z-50 left-0 right-0 top-full mt-1.5 bg-surface-card border-2 border-line-strong max-h-[21rem] overflow-y-auto">
                    {hits.length === 0 && <li className="px-4 py-4 text-[18px] text-fg">No handheld matches that.</li>}
                    {hits.map((c) => {
                        const inner = (
                            <>
                                <PickPicture image={c.image} />
                                <span className="py-2.5">{whole(c.label)}</span>
                            </>
                        );
                        return (
                            <li key={c.slug}>
                                {hrefFor
                                    ? <Link href={hrefFor(c.slug)} className={item}>{inner}</Link>
                                    : <button type="button" onClick={() => { onPick?.(c); setOpen(false); setQ(''); }} className={item}>{inner}</button>}
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
