import type { ButtonHTMLAttributes, ReactNode } from 'react';

/** A filter toggle. Selected chips fill with the page colour. */
export function Chip({ selected = false, children, className = '', ...rest }:
    { selected?: boolean; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
    return (
        <button
            type="button"
            aria-pressed={selected}
            className={`h-8 px-3 font-mono text-ds-caption border transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-page ${
                selected ? 'bg-page text-page-ink border-page' : 'text-fg-secondary border-line hover:border-page hover:text-fg'
            } ${className}`}
            {...rest}
        >
            {children}
        </button>
    );
}
