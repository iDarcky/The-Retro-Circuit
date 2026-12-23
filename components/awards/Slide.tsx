import type { ReactNode } from 'react';

/**
 * One full-screen section of the awards page: the body over a faint 12-column grid.
 * (A divider strip used to name each section; it repeated the title and cost height, so it went.)
 */
export function Slide({
    id,
    label,
    fill = false,
    story,
    backdrop,
    className = '',
    children,
}: {
    /** Drawn behind the content across the whole slide (the floating handhelds). */
    backdrop?: ReactNode;
    id: string;
    label: string;
    /** For award stories: the chapter and place, read by the fixed story bar (StoryProgress). */
    story?: { chapter: string; index: number; total: number };
    /** The body fills the whole height (award stories) instead of sitting in the middle. */
    fill?: boolean;
    className?: string;
    children: ReactNode;
}) {
    return (
        <section
            id={id}
            aria-label={label}
            data-awards-slide
            data-chapter={story?.chapter}
            data-index={story?.index}
            data-total={story?.total}
            className={`awards-slide relative flex flex-col ${fill ? 'awards-story' : ''} ${className}`}>
            {backdrop}
            <div
                className={`relative z-[1] flex-1 w-full max-w-[1320px] mx-auto px-4 md:px-10 ${
                    fill
                        ? 'flex flex-col pt-14 pb-8 max-md:[@media(max-height:620px)]:pb-4 md:pt-16 md:pb-10'
                        : 'grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-x-6 md:gap-y-0 content-center py-8 md:py-16'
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
