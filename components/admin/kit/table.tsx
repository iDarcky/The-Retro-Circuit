import type { ReactNode } from 'react';
import { Gamepad2 } from 'lucide-react';

/* Table pieces shared by the admin lists: square, one line between rows, numbers in mono. */

/** Scrolls sideways inside its box on a phone, so the page never does. */
export function TableBox({ children, minWidth, framed = false }: { children: ReactNode; minWidth: number; framed?: boolean }) {
    return (
        <div className={`relative overflow-x-auto ${framed ? 'border border-line bg-surface-card' : ''}`}>
            <table className="w-full text-left text-ds-label font-normal" style={{ minWidth }}>{children}</table>
        </div>
    );
}

const TH = 'py-2.5 px-3 first:pl-5 last:pr-5 text-ds-caption font-normal whitespace-nowrap';
export const TD = 'py-2.5 px-3 first:pl-5 last:pr-5 align-middle';
export const TDN = `${TD} text-right font-mono text-ds-caption tabular-nums`;
export const ROW = 'border-t border-line hover:bg-surface-raised';

export const Th = ({ children, right = false, className = '' }: { children?: ReactNode; right?: boolean; className?: string }) =>
    <th scope="col" className={`${TH} text-fg-muted ${right ? 'text-right' : ''} ${className}`}>{children}</th>;

/** A header that sorts by its column. Names go A to Z, everything else highest first. */
export function SortTh<K extends string>({ k, sort, onSort, children, right = false, up = false, className = '' }: {
    k: K; sort: K; onSort: (k: K) => void; children: ReactNode; right?: boolean; up?: boolean; className?: string;
}) {
    const on = sort === k;
    return (
        <th scope="col" aria-sort={on ? (up ? 'ascending' : 'descending') : 'none'} className={`${TH} ${right ? 'text-right' : ''} ${className}`}>
            <button type="button" onClick={() => onSort(k)} className={`hover:text-fg ${on ? 'text-fg' : 'text-fg-muted'}`}>
                {children}<span aria-hidden="true">{on ? (up ? ' ▴' : ' ▾') : ''}</span>
            </button>
        </th>
    );
}

/** A console's photo in a small square, or a pad when it has none. */
export function Thumb({ src, size = 40 }: { src: string | null | undefined; size?: number }) {
    return (
        <span className="shrink-0 grid place-items-center bg-surface-raised text-fg-muted overflow-hidden" style={{ width: size, height: size }} aria-hidden="true">
            {src
                // eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail, no need to spend image-optimisation quota
                ? <img src={src} alt="" loading="lazy" className="w-full h-full object-contain" />
                : <Gamepad2 size={Math.round(size * 0.45)} strokeWidth={1.5} />}
        </span>
    );
}

export const YOUR_CHECK = 'Your check';

/** What is still missing, as small amber tags. The owner's own check is grey: nothing is wrong, it is just next. */
export function Gaps({ list, none = 'Nothing' }: { list: string[]; none?: string }) {
    if (!list.length) return <span className="text-ds-caption text-fg-muted">{none}</span>;
    return (
        <span className="flex flex-wrap gap-1">
            {list.map(g => <span key={g} className={`text-ds-caption px-1.5 border whitespace-nowrap ${g === YOUR_CHECK ? 'border-line-strong text-fg-secondary' : 'border-amber-400/40 text-status-warning'}`}>{g}</span>)}
        </span>
    );
}

/** "12 of 123" with a button for the next rows. */
export function MoreRows({ shown, total, onMore, step = 25 }: { shown: number; total: number; onMore: () => void; step?: number }) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-t border-line text-ds-caption text-fg-muted">
            <span className="tabular-nums">Showing {Math.min(shown, total)} of {total}</span>
            {shown < total && (
                <button type="button" onClick={onMore} className="h-8 px-3 border border-line-strong text-ds-label font-normal text-fg-secondary hover:border-fg-muted hover:text-fg">
                    Show {Math.min(step, total - shown)} more
                </button>
            )}
        </div>
    );
}
