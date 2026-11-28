import type { HTMLAttributes, ReactNode } from 'react';

/** The card surface: 1px line, flat card colour, sharp corners. `interactive` adds a
 *  lighter border and 2px lift on hover. */
export function Box({ children, interactive = false, raised = false, className = '', ...rest }:
    { children: ReactNode; interactive?: boolean; raised?: boolean } & HTMLAttributes<HTMLDivElement>) {
    const surface = raised ? 'bg-surface-raised' : 'bg-surface-card';
    const hover = interactive ? 'transition duration-150 ease-out hover:border-fg-muted hover:-translate-y-0.5 motion-reduce:transform-none' : '';
    return <div className={`border border-line ${surface} ${hover} ${className}`} {...rest}>{children}</div>;
}
