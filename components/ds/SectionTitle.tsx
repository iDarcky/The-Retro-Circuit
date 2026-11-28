import type { ReactNode } from 'react';

/** Small pixel heading inside a page. White: only the page header carries the page colour. */
export function SectionTitle({ children, aside, id }: { children: ReactNode; aside?: ReactNode; id?: string }) {
    return (
        <div className="mb-6 flex items-baseline justify-between gap-4">
            <h2 id={id} className="font-pixel text-ds-title uppercase text-fg">{children}</h2>
            {aside && <div className="font-mono text-ds-label text-fg-muted">{aside}</div>}
        </div>
    );
}
