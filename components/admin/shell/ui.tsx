'use client';

import Link from './AdminLink';
import type { ReactNode } from 'react';

/* Small shared pieces for the admin, on the site's design system: square, flat, 1px
 * lines, Geist for text, the pixel font for page titles only. */

export const adminInputClass =
    'w-full h-10 bg-surface-page border border-line-strong px-3 text-ds-body text-fg placeholder:text-fg-muted ' +
    'outline-none focus:border-page disabled:opacity-50';
export const adminTextareaClass =
    'w-full min-h-[96px] bg-surface-page border border-line-strong px-3 py-2 text-ds-body text-fg placeholder:text-fg-muted ' +
    'outline-none focus:border-page resize-y';
export const adminLabelClass = 'block text-ds-label font-normal text-fg-secondary mb-1.5';
export const adminNoteClass = 'mt-1 text-ds-caption text-fg-muted';
export const adminErrorClass = 'mt-1 text-ds-caption text-status-error';

/** A field counts as filled when it holds anything but null, undefined, '' or []. */
export const isFilled = (v: unknown): boolean =>
    !(v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0));

export function AdminPage({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
    return <div className={`w-full ${wide ? 'max-w-[1600px]' : 'max-w-[1400px]'} px-4 md:px-8 pt-6 pb-16`}>{children}</div>;
}

export function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
    return (
        <nav aria-label="Breadcrumb" className="text-ds-caption text-fg-muted mb-2 flex flex-wrap gap-1">
            {items.map((c, i) => (
                <span key={i} className="flex gap-1">
                    {i > 0 && <span aria-hidden="true">/</span>}
                    {c.href ? <Link href={c.href} className="hover:text-fg">{c.label}</Link> : <span className="text-fg-secondary">{c.label}</span>}
                </span>
            ))}
        </nav>
    );
}

export function AdminTitle({ children, sub, actions, small = false }: { children: ReactNode; sub?: ReactNode; actions?: ReactNode; small?: boolean }) {
    return (
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div className="min-w-0">
                <h1 className={`font-pixel ${small ? 'text-[16px]' : 'text-[20px] md:text-[24px]'} leading-tight bg-gradient-to-r from-page to-page-2 bg-clip-text text-transparent break-words`}>
                    {children}<span className="ds-cursor text-page">_</span>
                </h1>
                {sub && <div className="mt-2 text-ds-body text-fg-secondary">{sub}</div>}
            </div>
            {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
    );
}

const STATUS_TONE: Record<string, string> = {
    published: 'text-status-success border-emerald-400/40',
    live: 'text-status-success border-emerald-400/40',
    review: 'text-status-warning border-amber-400/40',
    archived: 'text-status-error border-rose-400/40',
    draft: 'text-fg-secondary border-line-strong',
};

export function StatusChip({ status }: { status?: string | null }) {
    const s = (status || 'draft').toLowerCase();
    return (
        <span className={`inline-flex items-center h-6 px-2 border text-ds-caption whitespace-nowrap ${STATUS_TONE[s] ?? STATUS_TONE.draft}`}>
            {s.charAt(0).toUpperCase() + s.slice(1)}
        </span>
    );
}

/** Filled / total, green when complete. */
export function Counter({ filled, total }: { filled: number; total: number }) {
    if (!total) return null;
    return (
        <span className={`font-mono text-ds-caption tabular-nums ${filled === total ? 'text-status-success' : 'text-fg-muted'}`}>
            {filled}/{total}
        </span>
    );
}

/** A collapsible editor section with a filled counter in its header. */
export function EditorSection({ id, title, hint, filled, total, open, onToggle, children }: {
    id: string; title: string; hint?: string; filled?: number; total?: number;
    open: boolean; onToggle: () => void; children: ReactNode;
}) {
    return (
        <section id={id} className="border border-line bg-surface-card mb-3 scroll-mt-24">
            <button
                type="button"
                onClick={onToggle}
                aria-expanded={open}
                className="w-full flex items-center gap-3 px-4 md:px-5 h-12 text-left hover:bg-surface-raised"
            >
                <span className={`text-fg-muted text-ds-caption transition-transform ${open ? '' : '-rotate-90'}`} aria-hidden="true">▾</span>
                <span className="text-ds-body font-semibold text-fg">{title}</span>
                {hint && <span className="hidden sm:inline text-ds-caption text-fg-muted truncate">{hint}</span>}
                <span className="ml-auto">{typeof filled === 'number' && typeof total === 'number' && <Counter filled={filled} total={total} />}</span>
            </button>
            {open && <div className="border-t border-line p-4 md:p-5">{children}</div>}
        </section>
    );
}

export type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

export function SaveIndicator({ state, message }: { state: SaveState; message?: string | null }) {
    const tone = state === 'error' ? 'bg-status-error' : state === 'saving' || state === 'dirty' ? 'bg-status-warning' : 'bg-status-success';
    const text =
        state === 'saving' ? 'Saving…' :
        state === 'dirty' ? 'Unsaved changes' :
        state === 'error' ? (message || 'Could not save') :
        state === 'saved' ? (message || 'All changes saved') :
        'No changes yet';
    return (
        <span className="flex items-center gap-2 text-ds-label font-normal text-fg-secondary min-w-0" role="status" aria-live="polite">
            <span className={`w-2 h-2 shrink-0 ${tone}`} aria-hidden="true" />
            <span className={`truncate ${state === 'error' ? 'text-status-error' : ''}`}>{text}</span>
        </span>
    );
}

/** The bar that sticks to the bottom of an editor. */
export function SaveBar({ children }: { children: ReactNode }) {
    return (
        <div className="sticky bottom-0 z-20 -mx-4 md:-mx-8 mt-6 px-4 md:px-8 py-3 bg-surface-page border-t border-line-strong flex flex-wrap items-center gap-3">
            {children}
        </div>
    );
}

export const outlineBtn =
    'inline-flex h-10 items-center justify-center gap-2 px-4 border border-fg-muted text-ds-label text-fg hover:bg-fg hover:text-surface-page hover:border-fg ' +
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:opacity-40 whitespace-nowrap';
export const mainBtn =
    'inline-flex h-10 items-center justify-center gap-2 px-4 bg-violet-600 text-white border border-violet-600 text-ds-label hover:bg-violet-500 hover:border-violet-500 ' +
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:opacity-40 whitespace-nowrap';
