import Link from '../ui/HoverPrefetchLink';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Kind = 'main' | 'outline';

const base = 'inline-flex h-10 items-center justify-center gap-2 px-[18px] font-mono text-ds-label transition-colors duration-150 ' +
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:opacity-40 disabled:pointer-events-none';
const kinds: Record<Kind, string> = {
    main: 'bg-fg text-surface-page border border-fg hover:bg-fg-secondary hover:border-fg-secondary',
    outline: 'bg-transparent text-fg border border-line hover:border-fg',
};

export const buttonClass = (kind: Kind = 'main') => `${base} ${kinds[kind]}`;

/** The only two button kinds: `main` (filled white) and `outline`. Neutral on every page. Pass href for a link. */
export function Button({ kind = 'main', href, children, className = '', ...rest }:
    { kind?: Kind; href?: string; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
    const cls = `${buttonClass(kind)} ${className}`;
    if (href) return <Link href={href} className={cls}>{children}</Link>;
    return <button type="button" className={cls} {...rest}>{children}</button>;
}
