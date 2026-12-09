import Link from '../shell/AdminLink';
import type { ReactNode } from 'react';

/** Week-on-week change, or nothing when there is no earlier week to compare with. */
export function Change({ now, before }: { now: number; before: number }) {
    if (!before) return null;
    const pct = Math.round(((now - before) / before) * 100);
    if (pct === 0) return <span className="text-ds-caption text-fg-muted">same as the week before</span>;
    return (
        <span className={`text-ds-caption tabular-nums ${pct > 0 ? 'text-status-success' : 'text-status-error'}`}>
            {pct > 0 ? '▲' : '▼'} {Math.abs(pct)}% on the week before
        </span>
    );
}

/** A row of small bars, one per value, for a trend at a glance. */
export function Spark({ values, colour = 'var(--page)', label }: { values: number[]; colour?: string; label?: string }) {
    const max = Math.max(1, ...values);
    return (
        <div className="flex items-end gap-[2px] h-8" role="img" aria-label={label ?? 'Trend'}>
            {values.map((v, i) => (
                <span key={i} className="flex-1" style={{ height: v ? `${Math.max(8, (v / max) * 100)}%` : '1px', background: v ? colour : 'var(--line-strong)' }} />
            ))}
        </div>
    );
}

/** Tiles in a shared-border grid. */
export function StatRow({ children, cols = 4 }: { children: ReactNode; cols?: 2 | 3 | 4 }) {
    const c = cols === 4 ? 'sm:grid-cols-2 xl:grid-cols-4' : cols === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2';
    return <div className={`grid grid-cols-1 ${c} pl-px pt-px`}>{children}</div>;
}

/** One number with its label, an optional note and trend, and a link to the list behind it. */
export function StatTile({ label, value, sub, foot, href, tone }: {
    label: string; value: ReactNode; sub?: ReactNode; foot?: ReactNode; href?: string; tone?: 'warning' | 'success' | 'muted';
}) {
    const colour = tone === 'warning' ? 'text-status-warning' : tone === 'success' ? 'text-status-success' : tone === 'muted' ? 'text-fg-muted' : 'text-fg';
    const body = (
        <>
            <span className="flex items-center justify-between gap-2 text-ds-label font-normal text-fg-secondary">
                {label}
                {href && <span className="text-fg-muted group-hover:text-fg" aria-hidden="true">→</span>}
            </span>
            <span className={`block mt-2 text-[32px] leading-none font-semibold tabular-nums ${colour}`}>{value}</span>
            {sub && <span className="block mt-2 min-h-[18px]">{sub}</span>}
            {foot && <span className="block mt-3">{foot}</span>}
        </>
    );
    const cls = '-ml-px -mt-px border border-line bg-surface-card p-5 flex flex-col';
    return href
        ? <Link href={href} className={`${cls} group hover:bg-surface-raised`}>{body}</Link>
        : <div className={cls}>{body}</div>;
}

/** A titled box for a dashboard grid. */
export function Panel({ title, action, children, className = '', id }: { title: string; action?: ReactNode; children: ReactNode; className?: string; id?: string }) {
    return (
        <section id={id} className={`border border-line bg-surface-card scroll-mt-24 ${className}`}>
            <div className="flex items-center justify-between gap-3 px-5 h-12 border-b border-line">
                <h2 className="text-ds-body font-semibold text-fg">{title}</h2>
                {action && <span className="text-ds-caption text-fg-secondary">{action}</span>}
            </div>
            <div className="p-5">{children}</div>
        </section>
    );
}

/** Sentence-case filter chip, shared by the admin lists. */
export const chipClass = (on: boolean) =>
    `h-8 px-3 border text-ds-label font-normal whitespace-nowrap ${on ? 'bg-fg text-surface-page border-fg' : 'border-line-strong text-fg-secondary hover:border-fg-muted hover:text-fg'}`;
