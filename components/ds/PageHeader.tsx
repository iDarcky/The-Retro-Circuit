import type { ReactNode } from 'react';

/** The one header every main page starts with: pixel title, the second part in the page
 *  colour gradient, a blinking cursor, then a Geist subtitle and optional actions. */
export function PageHeader({ lead, accent, subtitle, actions }: {
    lead: string;
    accent: string;
    subtitle?: ReactNode;
    actions?: ReactNode;
}) {
    return (
        <header className="pt-12 md:pt-20 pb-10 md:pb-14">
            <h1 className="font-pixel text-ds-display-sm md:text-ds-display text-fg text-balance">
                {lead}{' '}
                <span className="bg-gradient-to-r from-page to-page-2 bg-clip-text text-transparent">
                    {accent}
                </span>
                <span aria-hidden="true" className="ds-cursor text-page-2">_</span>
            </h1>
            {subtitle && <p className="mt-5 max-w-[52ch] text-ds-body-lg text-fg-secondary">{subtitle}</p>}
            {actions && <div className="mt-6 flex flex-wrap gap-3">{actions}</div>}
        </header>
    );
}
