'use client';
import { useId } from 'react';
import { ListboxControl } from './Listbox';

export interface DropdownOption { value: string; label: string }

/** The system's select: a labelled button that opens a list. Keyboard: arrows, Enter,
 *  Escape, Home/End and type-to-jump. See Listbox.tsx for why it is not Radix. */
export function Dropdown({ label, value, options, onChange, className = '', inline = false }: {
    label: string;
    value: string;
    options: DropdownOption[];
    onChange: (value: string) => void;
    className?: string;
    /** Label beside a shorter button, for toolbars and tab rows. */
    inline?: boolean;
}) {
    const id = useId();
    return (
        <div className={`flex ${inline ? 'items-center gap-3' : 'flex-col gap-1.5'} ${className}`}>
            <span id={`${id}-l`} className="shrink-0 font-mono text-ds-caption text-fg-muted">{label}</span>
            <ListboxControl
                value={value}
                options={options}
                onChange={onChange}
                placeholder={options[0]?.label}
                ariaLabelledby={`${id}-l`}
                className="w-full"
                triggerClassName={`${inline ? 'h-9 text-ds-label' : 'h-10 text-ds-body'} bg-surface-raised border border-line px-3 text-fg transition-colors duration-150 hover:border-fg-muted focus:outline-none focus-visible:border-fg-secondary aria-expanded:border-fg-secondary`}
            />
        </div>
    );
}
