import type { ReactNode } from 'react';

/**
 * The News & Guides header, the same as every main page on the design system: pixel
 * title left-aligned, the last part in the page colour gradient (orange, from
 * data-page="news") with the slow cursor, then a plain subtitle.
 */
export default function PageHeader({
    lead,
    accent,
    sub,
    above,
    children,
    small = false,
}: {
    lead: string;
    accent: string;
    sub?: string;
    above?: ReactNode;
    children?: ReactNode;
    /** Article titles run long, so they sit a size down. */
    small?: boolean;
}) {
    return (
        <header className="border-b border-line">
            {/* Index width like the Vault and Fabricators; an article keeps the narrower reading width. */}
            <div className={`${small ? 'max-w-[1064px] px-4 md:px-8' : 'max-w-[1400px] px-5 md:px-12'} mx-auto pt-8 md:pt-12 pb-6 md:pb-8`}>
                {above}
                <h1 className={`m-0 font-pixel text-fg text-balance ${small ? 'text-ds-title md:text-ds-display-sm leading-snug' : 'text-ds-display-sm md:text-ds-display'}`}>
                    {lead ? `${lead} ` : null}
                    <span className="bg-gradient-to-r from-page to-page-2 bg-clip-text text-transparent">{accent}</span>
                    <span aria-hidden="true" className="ds-cursor text-page-2">_</span>
                </h1>
                {sub && <p className="mt-3 mb-0 max-w-[60ch] text-ds-body text-fg-secondary">{sub}</p>}
                {children}
            </div>
        </header>
    );
}
