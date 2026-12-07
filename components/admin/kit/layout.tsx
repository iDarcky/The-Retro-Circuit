'use client';

import { useRef, type MouseEvent, type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';

/** Filled / total, green when complete. */
export function Counter({ filled, total }: { filled: number; total: number }) {
    if (!total) return null;
    const done = filled === total;
    return (
        <span className="flex items-center gap-2" aria-label={`${filled} of ${total} filled`}>
            <span className="hidden sm:block w-16 h-1 bg-surface-raised" aria-hidden="true">
                <span className={`block h-full ${done ? 'bg-status-success' : 'bg-fg-muted'}`} style={{ width: `${Math.round((filled / total) * 100)}%` }} />
            </span>
            <span className={`font-mono text-ds-caption tabular-nums ${done ? 'text-status-success' : 'text-fg-muted'}`}>{filled}/{total}</span>
        </span>
    );
}

/**
 * One section of an editor: a header row that opens and closes it, then its fields in a
 * two-column grid (one column in focus mode or on a narrow window).
 * In focus mode (`narrow`) an open section's header sticks to the top while you scroll
 * through its fields, so it can be closed from anywhere; closing it brings you back to it.
 */
export function Section({ id, title, hint, filled, total, open, onToggle, narrow = false, children }: {
    id: string; title: string; hint?: string; filled?: number; total?: number;
    open: boolean; onToggle: () => void; narrow?: boolean; children: ReactNode;
}) {
    const ref = useRef<HTMLElement>(null);
    const pinned = narrow && open;
    const toggle = (e: MouseEvent<HTMLButtonElement>) => {
        // Closing from the pinned header, with the section's top scrolled away: once it folds
        // up, bring its header back into view instead of leaving you further down the page.
        const el = ref.current;
        // The header is stuck when it sits lower than the section's own top edge.
        const scrolledPast = pinned && !!el && el.getBoundingClientRect().top < e.currentTarget.getBoundingClientRect().top - 1;
        onToggle();
        if (scrolledPast) requestAnimationFrame(() => el?.scrollIntoView({ block: 'start' }));
    };
    return (
        <section ref={ref} id={id} className="border border-line bg-surface-card scroll-mt-4 -mt-px first:mt-0">
            <button type="button" onClick={toggle} aria-expanded={open}
                className={`w-full flex items-center gap-3 px-5 h-14 text-left hover:bg-surface-raised ${pinned ? 'sticky top-0 z-[5] bg-surface-card border-b border-line' : ''}`}>
                <ChevronRight size={16} strokeWidth={1.5} className={`shrink-0 text-fg-muted transition-transform duration-150 ${open ? 'rotate-90' : ''}`} />
                <span className="text-ds-body-lg font-semibold text-fg">{title}</span>
                {hint && <span className="hidden md:inline text-ds-caption text-fg-muted truncate">{hint}</span>}
                <span className="ml-auto">{typeof filled === 'number' && typeof total === 'number' && <Counter filled={filled} total={total} />}</span>
            </button>
            {open && (
                // A form only so password managers can be told to stay out: Dashlane reads
                // data-form-type from the form, not just the field. It never submits.
                <form data-form-type="other" autoComplete="off" noValidate onSubmit={(e) => e.preventDefault()}
                    className={`${pinned ? '' : 'border-t border-line '}px-5 py-5 grid gap-x-6 gap-y-5 ${narrow ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
                    {children}
                </form>
            )}
        </section>
    );
}

/** A small heading inside a section that starts a new group of fields on its own row. */
export function Group({ title, children }: { title: string; children?: ReactNode }) {
    return (
        <div className="col-span-full flex items-center gap-3 pt-2 first:pt-0">
            <span className="text-ds-label font-semibold text-fg whitespace-nowrap">{title}</span>
            <span className="flex-1 h-px bg-line" aria-hidden="true" />
            {children}
        </div>
    );
}

/** Takes the remaining cell so the next field starts on a new row. */
export const Spacer = () => <div className="hidden md:block" aria-hidden="true" />;

export type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

export function SaveStatus({ state, message }: { state: SaveState; message?: string | null }) {
    const tone = state === 'error' ? 'bg-status-error' : state === 'saving' || state === 'dirty' ? 'bg-status-warning' : 'bg-status-success';
    const text =
        state === 'saving' ? 'Saving…' :
        state === 'dirty' ? 'Unsaved change' :
        state === 'error' ? (message || 'Could not save') :
        state === 'saved' ? (message || 'Saved') :
        'Changes save when you leave a field';
    return (
        <span className="flex items-center gap-2 text-ds-label font-normal text-fg-secondary min-w-0" role="status" aria-live="polite">
            <span className={`w-2 h-2 shrink-0 rounded-full ${tone}`} aria-hidden="true" />
            <span className={`truncate ${state === 'error' ? 'text-status-error' : ''}`}>{text}</span>
        </span>
    );
}

/** "Show 10 more / Show all" under a list that starts at 10 rows. Renders nothing when all are shown. */
export function ShowMore({ shown, total, onMore, onAll, step = 10 }: { shown: number; total: number; onMore: () => void; onAll: () => void; step?: number }) {
    if (shown >= total) return null;
    const btn = 'h-9 px-3 border border-line-strong text-ds-label font-normal text-fg-secondary hover:border-fg-muted hover:text-fg';
    return (
        <div className="flex flex-wrap items-center gap-2 mt-3">
            <button type="button" className={btn} onClick={onMore}>Show {Math.min(step, total - shown)} more</button>
            <button type="button" className={btn} onClick={onAll}>Show all {total}</button>
            <span className="text-ds-caption text-fg-muted tabular-nums">{shown} of {total}</span>
        </div>
    );
}
