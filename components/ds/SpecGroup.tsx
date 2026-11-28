import type { ReactNode } from 'react';

/** A foldable group of spec rows, open by default. */
export function SpecGroup({ title, rows, open = true }: { title: string; rows: [string, ReactNode][]; open?: boolean }) {
    return (
        <details open={open} className="group border border-line bg-surface-card">
            <summary className="flex h-12 cursor-pointer list-none items-center justify-between px-4 [&::-webkit-details-marker]:hidden">
                <span className="font-pixel text-ds-caption uppercase text-page">{title}</span>
                <span aria-hidden="true" className="font-mono text-fg-muted transition-transform duration-200 group-open:rotate-90">▸</span>
            </summary>
            <dl className="border-t border-line">
                {rows.map(([k, v]) => (
                    <div key={k} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 border-b border-line px-4 py-2.5 last:border-b-0">
                        <dt className="font-mono text-ds-label text-fg-muted">{k}</dt>
                        <dd className="text-ds-body text-fg">{v}</dd>
                    </div>
                ))}
            </dl>
        </details>
    );
}
