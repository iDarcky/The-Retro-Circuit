'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export interface DropdownOption { value: string; label: string }

/** The system's select: a labelled button that opens a list. Keyboard: Enter/Space or
 *  arrow keys open it, arrows move, Enter picks, Escape closes. */
export function Dropdown({ label, value, options, onChange, className = '' }: {
    label: string;
    value: string;
    options: DropdownOption[];
    onChange: (value: string) => void;
    className?: string;
}) {
    const [open, setOpen] = useState(false);
    const [hi, setHi] = useState(0);
    const ref = useRef<HTMLDivElement>(null);
    const id = useId();
    const current = options.find((o) => o.value === value) ?? options[0];

    useEffect(() => {
        if (!open) return;
        const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
        document.addEventListener('mousedown', close);
        return () => document.removeEventListener('mousedown', close);
    }, [open]);

    const openAt = () => { setHi(Math.max(0, options.findIndex((o) => o.value === value))); setOpen(true); };
    const pick = (v: string) => { onChange(v); setOpen(false); };
    const onKey = (e: React.KeyboardEvent) => {
        if (!open) {
            if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openAt(); }
            return;
        }
        if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(options.length - 1, h + 1)); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(0, h - 1)); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(options[hi].value); }
        else if (e.key === 'Tab') setOpen(false);
    };

    return (
        <div ref={ref} className={`relative flex flex-col gap-1.5 ${className}`}>
            <span id={`${id}-l`} className="font-mono text-ds-caption text-fg-muted">{label}</span>
            <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-labelledby={`${id}-l ${id}-b`}
                id={`${id}-b`}
                onClick={() => (open ? setOpen(false) : openAt())}
                onKeyDown={onKey}
                className={`h-10 w-full flex items-center justify-between gap-2 bg-surface-raised border px-3 text-left text-ds-body text-fg transition-colors duration-150 focus:outline-none focus-visible:border-fg-secondary ${open ? 'border-fg-secondary' : 'border-line hover:border-fg-muted'}`}
            >
                <span className="truncate">{current?.label}</span>
                <ChevronDown size={16} strokeWidth={1.5} className={`shrink-0 text-fg-muted transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
                <ul role="listbox" aria-labelledby={`${id}-l`} className="absolute left-0 right-0 top-full mt-1 z-50 max-h-72 overflow-y-auto bg-surface-card border border-line-strong py-1">
                    {options.map((o, i) => (
                        <li
                            key={o.value}
                            role="option"
                            aria-selected={o.value === value}
                            onMouseEnter={() => setHi(i)}
                            onMouseDown={(e) => { e.preventDefault(); pick(o.value); }}
                            className={`flex items-center justify-between gap-2 px-3 h-9 cursor-pointer text-ds-body ${i === hi ? 'bg-surface-raised text-fg' : 'text-fg-secondary'}`}
                        >
                            <span className="truncate">{o.label}</span>
                            {o.value === value && <Check size={14} strokeWidth={1.5} className="shrink-0 text-fg" />}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
