import type { ReactNode } from 'react';

/**
 * One full-screen section of the awards page: a divider strip on top, then the body over a
 * faint 12-column grid. The strip names the section on the left and the edition on the right.
 */
export function Slide({
    id,
    label,
    edition,
    plain = false,
    fill = false,
    className = '',
    children,
}: {
    id: string;
    label: string;
    edition?: string;
    /** No divider strip (the opening section). */
    plain?: boolean;
    /** The body fills the whole height (award stories) instead of sitting in the middle. */
    fill?: boolean;
    className?: string;
    children: ReactNode;
}) {
    return (
        <section id={id} aria-label={label} data-awards-slide className={`awards-slide relative flex flex-col ${className}`}>
            {!plain && (
                <div className="awards-strip flex items-stretch h-10 border-b border-line-strong bg-surface-card font-mono text-ds-caption">
                    <span className="flex items-center gap-2.5 px-4 md:px-6 text-fg">
                        <span aria-hidden className="w-2 h-2 bg-page" />
                        {label}
                    </span>
                    {edition && (
                        <span className="ml-auto hidden sm:flex items-center px-4 md:px-6 border-l border-line-strong text-fg-muted">{edition}</span>
                    )}
                </div>
            )}
            <div
                className={`flex-1 grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-x-6 md:gap-y-0 w-full max-w-[1320px] mx-auto px-4 md:px-10 ${
                    fill ? 'content-stretch pt-6 pb-32 md:py-8' : 'content-center pt-12 pb-32 md:py-16'
                }`}
            >
                {children}
            </div>
        </section>
    );
}

/** A dashed note shown on previews where the owner's own words or picks still need to go. */
export function OwnerNote({ children }: { children: ReactNode }) {
    return (
        <p className="m-0 border-l-2 border-dashed border-page pl-3 font-mono text-ds-label text-fg-muted">
            {children}
        </p>
    );
}
