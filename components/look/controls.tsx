'use client';

import { useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { ListboxControl, type ListboxOption } from '../ds/Listbox';
import { field } from './styles';

/* Form controls of the public site's look: big labels, 52px boxes, nothing under 16px. */

export const labelText = 'text-[17px] leading-[1.35] text-fg-secondary';
const quiet = { autoComplete: 'off', 'data-form-type': 'other', 'data-lpignore': 'true', 'data-1p-ignore': '' };

/** A labelled text box. Password managers are told to stay out unless `autoComplete` is set. */
export function TextField({ label, className = '', ...rest }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
    return (
        <label className={`flex flex-col gap-1.5 ${className}`}>
            <span className={labelText}>{label}</span>
            <input className={field} {...(rest.autoComplete ? {} : quiet)} {...rest} />
        </label>
    );
}

export function TextArea({ label, ...rest }: { label: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
    return (
        <label className="flex flex-col gap-1.5">
            <span className={labelText}>{label}</span>
            <textarea className={`${field} !h-auto py-3 leading-[1.45] resize-y`} {...rest} />
        </label>
    );
}

/** A labelled button that opens a list (see ds/Listbox for why it is not Radix). */
export function Dropdown({ label, value, options, onChange, className = '', inline = false }: {
    label: string;
    value: string;
    options: ListboxOption[];
    onChange: (value: string) => void;
    className?: string;
    /** Label beside the button instead of above it. */
    inline?: boolean;
}) {
    const id = useId();
    return (
        <div className={`flex ${inline ? 'items-center gap-3' : 'flex-col gap-1.5'} ${className}`}>
            <span id={`${id}-l`} className={`shrink-0 ${labelText}`}>{label}</span>
            <ListboxControl
                value={value}
                options={options}
                onChange={onChange}
                placeholder={options[0]?.label}
                ariaLabelledby={`${id}-l`}
                className="w-full [&_[role=option]>span]:whitespace-normal"
                triggerClassName={`${field} aria-expanded:border-link`}
                optionClassName="px-4 py-2 min-h-[46px] text-[18px] leading-[1.3]"
            />
        </div>
    );
}

/** An on/off choice in a group of filters. */
export function Choice({ selected, onClick, children, className = '' }: { selected: boolean; onClick: () => void; children: ReactNode; className?: string }) {
    return (
        <button
            type="button"
            aria-pressed={selected}
            onClick={onClick}
            className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 border-2 text-[17px] leading-[1.2] whitespace-nowrap transition-colors ${selected ? 'border-link bg-surface-card text-fg font-bold' : 'border-line text-fg-secondary hover:border-fg-secondary hover:text-fg'} ${className}`}
        >
            {children}
        </button>
    );
}
