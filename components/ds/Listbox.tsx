'use client';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export interface ListboxOption { value: string; label: string; muted?: boolean }

/**
 * A button that opens a list of options, positioned with plain CSS under (or above) the
 * button.
 *
 * Not Radix on purpose: the site zooms the whole page on wide screens (globals.css,
 * `html { zoom }`), and Radix places its popup with measured screen coordinates, which
 * the zoom throws off. The popup landed left of the button and too wide. A list that
 * sits in the button's own box is zoomed along with it and cannot drift.
 */
export function ListboxControl({
    value, options, onChange, placeholder = 'Choose', className = '', triggerClassName = '', optionClassName = 'px-3 h-9 text-ds-body', id, ariaLabel, ariaLabelledby, disabled = false,
}: {
    value: string;
    options: ListboxOption[];
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
    triggerClassName?: string;
    /** Padding, height and text size of one line in the list. */
    optionClassName?: string;
    id?: string;
    ariaLabel?: string;
    ariaLabelledby?: string;
    disabled?: boolean;
}) {
    const listId = useId();
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(0);
    const [upward, setUpward] = useState(false);
    const wrap = useRef<HTMLDivElement>(null);
    const list = useRef<HTMLUListElement>(null);
    const typed = useRef({ text: '', at: 0 });
    const current = options.find((o) => o.value === value);

    const openList = () => {
        if (disabled) return;
        const r = wrap.current?.getBoundingClientRect();
        // Both numbers come from the same zoomed space, so comparing them is safe.
        if (r) setUpward(window.innerHeight - r.bottom < 260 && r.top > window.innerHeight - r.bottom);
        setActive(Math.max(0, options.findIndex((o) => o.value === value)));
        setOpen(true);
    };
    const choose = (i: number) => {
        const o = options[i];
        if (o) onChange(o.value);
        setOpen(false);
        wrap.current?.querySelector('button')?.focus();
    };

    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
        document.addEventListener('mousedown', onDown);
        return () => document.removeEventListener('mousedown', onDown);
    }, [open]);

    useEffect(() => {
        if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
    }, [open, active]);

    const onKey = (e: KeyboardEvent) => {
        if (!open) {
            if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openList(); }
            return;
        }
        if (e.key === 'Escape' || e.key === 'Tab') { setOpen(false); return; }
        if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(options.length - 1, a + 1)); return; }
        if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); return; }
        if (e.key === 'Home') { e.preventDefault(); setActive(0); return; }
        if (e.key === 'End') { e.preventDefault(); setActive(options.length - 1); return; }
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active); return; }
        if (e.key.length === 1) {
            // Type to jump: "sn" goes to Snapdragon.
            const now = e.timeStamp;
            typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : '') + e.key.toLowerCase(), at: now };
            const i = options.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.text));
            if (i >= 0) setActive(i);
        }
    };

    return (
        <div ref={wrap} className={`relative min-w-0 ${className}`} onKeyDown={onKey}>
            <button
                id={id}
                type="button"
                disabled={disabled}
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={open ? listId : undefined}
                aria-label={ariaLabel}
                aria-labelledby={ariaLabelledby}
                onClick={() => (open ? setOpen(false) : openList())}
                className={`group w-full min-w-0 flex items-center justify-between gap-2 text-left disabled:opacity-40 ${triggerClassName}`}
            >
                <span className={`truncate ${current && !current.muted ? '' : 'text-fg-muted'}`}>{current?.label ?? placeholder}</span>
                <ChevronDown size={16} strokeWidth={1.5} className={`shrink-0 text-fg-muted transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
                <ul
                    ref={list}
                    id={listId}
                    role="listbox"
                    aria-activedescendant={`${listId}-${active}`}
                    className={`absolute left-0 right-0 z-[200] max-h-72 overflow-y-auto py-1 bg-surface-card border border-line-strong ${upward ? 'bottom-full mb-1' : 'top-full mt-1'}`}
                >
                    {options.map((o, i) => {
                        const selected = o.value === value;
                        return (
                            <li
                                key={o.value}
                                id={`${listId}-${i}`}
                                role="option"
                                aria-selected={selected}
                                onMouseEnter={() => setActive(i)}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => choose(i)}
                                className={`flex items-center justify-between gap-2 cursor-pointer select-none ${optionClassName} ${
                                    i === active ? 'bg-surface-raised text-fg' : o.muted ? 'text-fg-muted' : selected ? 'text-fg' : 'text-fg-secondary'
                                }`}
                            >
                                <span className="truncate">{o.label}</span>
                                {selected && <Check size={14} strokeWidth={1.5} className="shrink-0" />}
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
