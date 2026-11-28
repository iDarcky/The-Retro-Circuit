import type { ButtonHTMLAttributes, ReactNode } from 'react';

/** A filter toggle. Selected chips fill white. */
export function Chip({ selected = false, children, className = '', ...rest }:
    { selected?: boolean; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
    return (
        <button
            type="button"
            aria-pressed={selected}
            className={`h-8 px-3 font-mono text-ds-caption border transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg ${
                selected ? 'bg-fg text-surface-page border-fg' : 'text-fg-secondary border-line hover:border-fg-muted hover:text-fg'
            } ${className}`}
            {...rest}
        >
            {children}
        </button>
    );
}
