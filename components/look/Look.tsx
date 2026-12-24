import type { ReactNode } from 'react';
import Link from '../ui/HoverPrefetchLink';
import { COLUMN, crumb, h1, h2, READ, titleSize, WIDE } from './styles';

/* The building blocks of every public page: the page itself, its coloured band, its sections. */

export type Tone = 'violet' | 'cyan' | 'yellow' | 'mint' | 'peach' | 'rose' | 'blue' | 'green';

/** The page. `page` is the older page name the header also uses; `tone` colours the band.
 *  `relative` matters: visually hidden text otherwise escapes the site's scroll area. */
export function Look({ page, tone, children, className = '' }: { page: string; tone: Tone; children: ReactNode; className?: string }) {
    return (
        <div data-page={page} data-look="page" data-tone={tone} className={`relative w-full grow bg-surface-page text-fg ${READ} ${className}`}>
            {children}
        </div>
    );
}

export interface Crumb { label: string; href?: string }

/** "Consoles / Retroid", with whatever sits at the other end of that line (Share). */
export function BandLine({ crumbs, aside }: { crumbs: Crumb[]; aside?: ReactNode }) {
    return (
        <div className="flex items-center justify-between gap-4 text-[17px] min-h-[44px]">
            <nav aria-label="Breadcrumb" className="min-w-0">
                {crumbs.map((c, i) => (
                    <span key={c.label}>
                        {i > 0 && <span aria-hidden="true" className="px-1.5 text-band-soft">/</span>}
                        {c.href ? <Link href={c.href} className={crumb}>{c.label}</Link> : <span className="text-band-soft">{c.label}</span>}
                    </span>
                ))}
            </nav>
            {aside}
        </div>
    );
}

/** The coloured top of a page: title and one line of what it is, with `art` standing on the
 *  bottom edge at the right (below the words on a phone). */
export function Band({ title, titleText, lead, crumbs, line, art, children, wide = false, artCentered = false }: {
    title: ReactNode;
    /** Plain text of the title when `title` is not a string; it decides the letter size. */
    titleText?: string;
    lead?: ReactNode;
    crumbs?: Crumb[];
    line?: ReactNode;
    art?: ReactNode;
    /** Buttons, dates and so on, under the lead. */
    children?: ReactNode;
    wide?: boolean;
    /** On phones: in the middle instead of at the right. */
    artCentered?: boolean;
}) {
    const text = titleText ?? (typeof title === 'string' ? title : '');
    return (
        <header className="cp-band bg-band text-band-ink">
            <div className={`${wide ? WIDE : COLUMN} ${crumbs || line ? 'pt-2.5 lg:pt-5' : 'pt-7 lg:pt-12'}`}>
                {(crumbs || line) && <BandLine crumbs={crumbs ?? []} aside={line} />}
                <div className={`flex flex-col lg:flex-row lg:items-end lg:justify-between lg:gap-14 ${crumbs || line ? 'mt-1.5 lg:mt-4' : ''}`}>
                    <div className={`min-w-0 lg:pb-12 ${art ? 'pb-6' : 'pb-9'}`}>
                        <h1 className={`${h1} ${titleSize(text)}`}>{title}</h1>
                        {lead && <div className="mt-3 lg:mt-5 max-w-[62ch] text-[19px] lg:text-[21px] leading-[1.5]">{lead}</div>}
                        {children}
                    </div>
                    {art && <div className={`shrink-0 max-w-full lg:self-end ${artCentered ? 'self-center' : 'self-end'}`}>{art}</div>}
                </div>
            </div>
        </header>
    );
}

/** One titled block of a page. */
export function Section({ id, title, aside, children, wide = false, className = '' }: { id: string; title: string; aside?: ReactNode; children: ReactNode; wide?: boolean; className?: string }) {
    return (
        <section id={id} aria-labelledby={`${id}-title`} className={`${wide ? WIDE : COLUMN} py-[30px] lg:py-10 first-of-type:pt-10 lg:first-of-type:pt-[60px] scroll-mt-[52px] lg:scroll-mt-10 ${className}`}>
            <div className="mb-[18px] lg:mb-[26px] flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
                <h2 id={`${id}-title`} className={h2}>{title}</h2>
                {aside}
            </div>
            {children}
        </section>
    );
}

/** The quiet line under a block. */
export const Note = ({ children, className = 'mt-4' }: { children: ReactNode; className?: string }) => (
    <p className={`text-[17px] leading-[1.5] text-fg-secondary ${className}`}>{children}</p>
);
