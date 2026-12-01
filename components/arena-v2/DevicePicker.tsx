'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from '../ui/HoverPrefetchLink';
import { Search } from 'lucide-react';

export interface PickerConsole {
    slug: string;
    label: string;
    image: string | null;
}

/** Type to filter the catalogue. Results float over the page, so opening the list never
 *  pushes the layout around; every result is a plain link or button. */
export default function DevicePicker({ consoles, hrefFor, onPick, label, autoFocus }: {
    consoles: PickerConsole[];
    hrefFor?: (slug: string) => string;
    onPick?: (c: PickerConsole) => void;
    label: string;
    autoFocus?: boolean;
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
     * left under the input and cap the list to it (never under 10rem, never over 18rem). */
    const [maxH, setMaxH] = useState<number | null>(null);
    const fit = useCallback(() => {
        const el = root.current?.querySelector('input');
        if (!el) return;
        const navGap = window.innerWidth < 768 ? 104 : 16; // bottom nav (56px) + its 24px offset + air
        const room = (window.visualViewport?.height ?? window.innerHeight) - el.getBoundingClientRect().bottom - navGap;
        setMaxH(Math.max(160, Math.min(288, Math.floor(room))));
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

    const item = 'w-full flex items-center gap-3 px-3 py-2 text-left text-ds-label text-fg-secondary hover:bg-surface-raised hover:text-fg focus-visible:bg-surface-raised focus-visible:text-fg focus:outline-none transition-colors';

    return (
        <div ref={root} className="relative scroll-mt-20">
            <label className="block font-mono text-ds-caption text-fg-muted mb-1.5">{label}</label>
            <div className="relative">
                <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-muted" aria-hidden />
                <input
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
                    className="w-full h-10 pl-9 pr-3 bg-surface-raised border border-line text-ds-body text-fg placeholder:text-fg-muted focus:outline-none focus:border-fg-secondary transition-colors"
                />
            </div>
            {open && (
                <ul id={listId} style={maxH ? { maxHeight: maxH } : undefined} className="absolute z-50 left-0 right-0 top-full mt-1 py-1 bg-surface-card border border-line-strong max-h-[18rem] overflow-y-auto">
                    {hits.length === 0 && <li className="px-3 py-3 text-ds-label text-fg-muted">No handheld matches that.</li>}
                    {hits.map((c) => {
                        const inner = (
                            <>
                                <span className="h-7 w-9 shrink-0 flex items-center justify-center">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    {c.image && <img src={c.image} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />}
                                </span>
                                <span className="truncate">{c.label}</span>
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
