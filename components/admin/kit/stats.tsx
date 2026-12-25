import Link from '../shell/AdminLink';
import type { ReactNode } from 'react';
import { num } from '../../../lib/admin/stats';

/** "▲ 20% on the 7 days before", or a quiet note when there is nothing to compare with. */
export function Delta({ now, before, what }: { now: number; before: number | null; what: string }) {
    const quiet = (t: string) => <span className="text-ds-caption text-fg-muted">{t}</span>;
    if (before == null) return quiet('Nothing earlier to compare yet');
    if (!before) return quiet(now ? `None ${what}` : 'None then either');
    const p = Math.round(((now - before) / before) * 100);
    if (p === 0) return quiet(`Same as ${what}`);
    return (
        <span className={`text-ds-caption tabular-nums ${p > 0 ? 'text-status-success' : 'text-status-error'}`}>
            {p > 0 ? '▲' : '▼'} {num(Math.abs(p))}% on {what}
        </span>
    );
}

const COLS = {
    2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-2 xl:grid-cols-4',
    5: 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5', 6: 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6',
};

/** Tiles in a shared-border grid. */
export function StatRow({ children, cols = 4 }: { children: ReactNode; cols?: 2 | 3 | 4 | 5 | 6 }) {
    return <div className={`grid grid-cols-2 ${COLS[cols]} pl-px pt-px`}>{children}</div>;
}

/** One number with its label, an optional note and trend. A link when it leads somewhere, a button when it filters the list under it. */
export function StatTile({ label, value, sub, foot, href, tone, onClick, on }: {
    label: string; value: ReactNode; sub?: ReactNode; foot?: ReactNode; href?: string; tone?: 'warning' | 'success' | 'muted';
    onClick?: () => void; on?: boolean;
}) {
    const colour = tone === 'warning' ? 'text-status-warning' : tone === 'success' ? 'text-status-success' : tone === 'muted' ? 'text-fg-muted' : 'text-fg';
    const body = (
        <>
            <span className="flex items-center justify-between gap-2 text-ds-label font-normal text-fg-secondary">
                {label}
                {href && <span className="text-fg-muted group-hover:text-fg" aria-hidden="true">→</span>}
            </span>
            <span className={`block mt-2 text-[26px] sm:text-[32px] leading-none font-semibold tabular-nums ${colour}`}>{value}</span>
            {sub && <span className="block mt-2 min-h-[18px] text-ds-caption text-fg-muted">{sub}</span>}
            {foot && <span className="block mt-auto pt-3">{foot}</span>}
        </>
    );
    const cls = `relative -ml-px -mt-px border bg-surface-card p-4 sm:p-5 flex flex-col text-left max-sm:last:odd:col-span-2 ${on ? 'border-page z-[1]' : 'border-line'}`;
    if (href) return <Link href={href} className={`${cls} group hover:bg-surface-raised`}>{body}</Link>;
    if (onClick) return <button type="button" onClick={onClick} aria-pressed={on} className={`${cls} hover:bg-surface-raised`}>{body}</button>;
    return <div className={cls}>{body}</div>;
}

/** A titled box for a dashboard grid. `note` says what to do with it; `flush` lets a table run edge to edge. */
export function Panel({ title, action, note, flush = false, children, className = '', id }: {
    title: ReactNode; action?: ReactNode; note?: ReactNode; flush?: boolean; children: ReactNode; className?: string; id?: string;
}) {
    return (
        <section id={id} className={`min-w-0 border border-line bg-surface-card scroll-mt-24 ${className}`}>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-2.5 min-h-[53px] border-b border-line">
                <h2 className="text-ds-body font-semibold text-fg">{title}</h2>
                {action && <span className="text-ds-caption text-fg-secondary">{action}</span>}
            </div>
            <div className={flush ? '' : 'p-5'}>
                {note && <p className={`text-ds-caption text-fg-muted ${flush ? 'px-5 pt-4' : 'mb-4'}`}>{note}</p>}
                {children}
            </div>
        </section>
    );
}

/** The "All consoles →" link in a box's corner. */
export const PanelLink = ({ href, children }: { href: string; children: ReactNode }) =>
    <Link href={href} className="text-fg-secondary hover:text-fg">{children} <span aria-hidden="true">→</span></Link>;

export const Quiet = ({ children }: { children: ReactNode }) => <p className="text-ds-label font-normal text-fg-muted">{children}</p>;

/** A labelled bar list: label and number, then its bar, with an optional line under it. */
export function BarList({ rows, empty, colourOf, note, href }: {
    rows: [string, number][]; empty: string; colourOf?: (l: string) => string; note?: (l: string) => ReactNode; href?: (l: string) => string | null | undefined;
}) {
    if (!rows.length) return <Quiet>{empty}</Quiet>;
    const max = Math.max(1, ...rows.map(r => r[1]));
    return (
        <ul className="flex flex-col gap-3.5">
            {rows.map(([l, n]) => {
                const to = href?.(l);
                return (
                    <li key={l}>
                        <span className="flex items-baseline justify-between gap-3 text-ds-label font-normal">
                            {to ? <Link href={to} className="min-w-0 truncate text-fg-secondary hover:text-fg" title={l}>{l}</Link>
                                : <span className="min-w-0 truncate text-fg-secondary" title={l}>{l}</span>}
                            <span className="font-mono text-ds-caption text-fg tabular-nums">{num(n)}</span>
                        </span>
                        <span className="block h-1.5 mt-1.5 bg-surface-raised" aria-hidden="true">
                            <span className="block h-full" style={{ width: `${(n / max) * 100}%`, background: colourOf?.(l) ?? 'var(--page)' }} />
                        </span>
                        {note?.(l)}
                    </li>
                );
            })}
        </ul>
    );
}

/** Sentence-case filter chip, shared by the admin lists. */
export const chipClass = (on: boolean) =>
    `h-8 px-3 border text-ds-label font-normal whitespace-nowrap ${on ? 'bg-fg text-surface-page border-fg' : 'border-line-strong text-fg-secondary hover:border-fg-muted hover:text-fg'}`;
