import type { ReactNode } from 'react';

/**
 * One full-screen "slide" of the awards page. The page snaps from slide to slide
 * (see `[data-awards]` in globals.css). Each slide has a plate bar on top, the body in the
 * middle and a thin foot line, over a faint 12-column grid.
 */
export function Slide({
    id,
    plate,
    plateRight,
    foot,
    footRight,
    label,
    children,
}: {
    id: string;
    plate: ReactNode[];
    plateRight?: ReactNode;
    foot?: ReactNode;
    footRight?: ReactNode;
    label: string;
    children: ReactNode;
}) {
    return (
        <section
            id={id}
            aria-label={label}
            data-awards-slide
            className="awards-slide relative grid grid-rows-[auto_1fr_auto] border-b border-line"
        >
            <div className="flex flex-wrap border-b border-line-strong font-mono text-ds-caption text-fg-muted">
                {plate.map((p, i) => (
                    <span key={i} className="px-4 py-2.5 border-r border-line-strong">
                        {p}
                    </span>
                ))}
                {plateRight && (
                    <span className="ml-auto px-4 py-2.5 border-l border-line-strong">{plateRight}</span>
                )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-x-6 md:gap-y-0 content-center w-full max-w-[1320px] mx-auto px-4 py-8 md:px-10 md:py-10">
                {children}
            </div>
            <div className="flex justify-between gap-3 border-t border-line-strong px-4 py-2.5 font-mono text-ds-caption text-fg-muted">
                <span>{foot}</span>
                <span>{footRight}</span>
            </div>
        </section>
    );
}

/** A dashed note shown on previews where the owner's own words still need to go. */
export function OwnerNote({ children }: { children: ReactNode }) {
    return (
        <p className="m-0 border-l-2 border-dashed border-page pl-3 font-mono text-ds-label text-fg-muted">
            {children}
        </p>
    );
}
