'use client';

import { useMemo, useState, useTransition } from 'react';
import { setVariantAsin } from '../../app/actions/commerce';
import { type AsinRow } from '../../app/actions/commerce';
import { chipClass } from './kit/stats';
import { ShowMore } from './kit/layout';
import { noAutofill } from './kit/fields';
import { StatusChip, adminInputClass } from './shell/ui';

type Filter = 'MISSING' | 'HAS' | 'ALL';

/**
 * ASIN backfill worklist.
 *
 * Only 13 of 273 variants carry an ASIN, so nearly every buy button falls back to an
 * Amazon *search* link. Amazon pays on qualifying sales and search links convert far
 * worse, which makes this the highest-value data gap on the site. Published devices
 * sort first because they are the only ones anyone can currently reach.
 */
export default function AsinWorklistClient({ rows }: { rows: AsinRow[] }) {
    const [filter, setFilter] = useState<Filter>('MISSING');
    const [search, setSearch] = useState('');
    const [drafts, setDrafts] = useState<Record<string, string>>({});
    const [saved, setSaved] = useState<Record<string, 'ok' | string>>({});
    const [pending, startTransition] = useTransition();
    const [limit, setLimit] = useState(10);

    const visible = useMemo(() => {
        const q = search.trim().toLowerCase();
        return rows
            .filter((r) => (filter === 'ALL' ? true : filter === 'HAS' ? !!r.amazon_asin : !r.amazon_asin))
            .filter((r) => !q || `${r.brand} ${r.console_name} ${r.variant_name}`.toLowerCase().includes(q))
            .sort((a, b) => {
                if (a.status !== b.status) return a.status === 'published' ? -1 : 1;
                return `${a.brand} ${a.console_name}`.localeCompare(`${b.brand} ${b.console_name}`);
            });
    }, [rows, filter, search]);

    const counts = useMemo(() => ({
        missing: rows.filter((r) => !r.amazon_asin).length,
        has: rows.filter((r) => r.amazon_asin).length,
        publishedMissing: rows.filter((r) => !r.amazon_asin && r.status === 'published').length,
    }), [rows]);

    const save = (r: AsinRow) => {
        const value = drafts[r.variant_id] ?? r.amazon_asin ?? '';
        startTransition(async () => {
            const res = await setVariantAsin(r.variant_id, value || null);
            setSaved((s) => ({ ...s, [r.variant_id]: res.success ? 'ok' : res.message || 'failed' }));
        });
    };

    /* Keyboard path: Enter saves and moves to the next row, Escape reverts the field.
     * At 501 rows the difference between four seconds and fifteen is an afternoon. */
    const focusRow = (index: number) => {
        const next = visible[index];
        if (!next) return;
        const go = () => {
            const el = document.querySelector<HTMLInputElement>(`input[data-asin-row="${next.variant_id}"]`);
            el?.focus();
            el?.select();
        };
        // The next row may still be behind "show more": reveal it, then focus after render.
        if (index >= limit) { setLimit(index + 10); setTimeout(go, 50); } else go();
    };

    const onFieldKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, r: AsinRow, index: number) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            save(r);
            focusRow(index + 1);
        } else if (e.key === 'Escape') {
            e.preventDefault();
            const el = e.currentTarget;
            el.value = r.amazon_asin || '';
            setDrafts((d) => ({ ...d, [r.variant_id]: r.amazon_asin || '' }));
            el.blur();
        }
    };

    const FILTERS: { f: Filter; label: string; n: number }[] = [
        { f: 'MISSING', label: 'Missing', n: counts.missing },
        { f: 'HAS', label: 'Has an ASIN', n: counts.has },
        { f: 'ALL', label: 'All', n: rows.length },
    ];
    const shown = visible.slice(0, limit);
    return (
        <div>
            <div className="flex flex-col md:flex-row md:items-center gap-3 mb-3">
                <div className="flex flex-wrap gap-1.5">
                    {FILTERS.map(({ f, label, n }) => (
                        <button key={f} type="button" onClick={() => { setFilter(f); setLimit(10); }} className={chipClass(filter === f)} aria-pressed={filter === f}>
                            {label} <span className="tabular-nums opacity-70">{n}</span>
                        </button>
                    ))}
                </div>
                <span className="text-ds-caption text-fg-muted">{counts.publishedMissing} published configurations missing one. Enter saves and moves on, Esc undoes.</span>
                <input type="search" {...noAutofill} aria-label="Filter by brand or device" value={search} onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter by brand or device" className={`${adminInputClass} md:w-64 md:ml-auto`} />
            </div>

            <div className="overflow-x-auto border border-line bg-surface-card">
                <table className="w-full text-left text-ds-label font-normal">
                    <thead>
                        <tr className="border-b border-line text-ds-caption text-fg-muted">
                            <th className="px-3 py-2.5 font-normal">Console</th>
                            <th className="px-3 py-2.5 font-normal">Configuration</th>
                            <th className="px-3 py-2.5 font-normal">Status</th>
                            <th className="px-3 py-2.5 font-normal">ASIN</th>
                            <th className="px-3 py-2.5 font-normal"><span className="sr-only">Save</span></th>
                        </tr>
                    </thead>
                    <tbody>
                        {shown.map((r, rowIndex) => {
                            const state = saved[r.variant_id];
                            return (
                                <tr key={r.variant_id} className="border-b border-line last:border-b-0">
                                    <td className="px-3 py-2.5">
                                        <a href={`https://www.amazon.com/s?k=${encodeURIComponent(`${r.brand ?? ''} ${r.console_name}`)}`} target="_blank" rel="noopener noreferrer"
                                            className="text-ds-body text-fg hover:text-page-2" title="Search Amazon for it">
                                            {r.brand} {r.console_name} <span className="text-fg-muted">↗</span>
                                        </a>
                                    </td>
                                    <td className="px-3 py-2.5 text-fg-secondary">{r.variant_name || '-'}</td>
                                    <td className="px-3 py-2.5"><StatusChip status={r.status} /></td>
                                    <td className="px-3 py-2.5">
                                        <input type="search" {...noAutofill} data-asin-row={r.variant_id} defaultValue={r.amazon_asin || ''}
                                            onChange={(e) => setDrafts((d) => ({ ...d, [r.variant_id]: e.target.value }))}
                                            onKeyDown={(e) => onFieldKeyDown(e, r, rowIndex)}
                                            aria-label={`Amazon ASIN for ${r.console_name} ${r.variant_name || ''}`}
                                            placeholder="B0XXXXXXXX" maxLength={10}
                                            className="w-36 h-9 bg-surface-raised border border-line px-2 font-mono text-ds-label uppercase text-fg placeholder:text-fg-muted focus:outline-none focus:border-fg-secondary" />
                                    </td>
                                    <td className="px-3 py-2.5 whitespace-nowrap">
                                        <button type="button" onClick={() => save(r)} disabled={pending}
                                            className="h-9 px-3 border border-line-strong text-ds-label text-fg-secondary hover:bg-fg hover:text-surface-page disabled:opacity-40">Save</button>
                                        {state === 'ok' && <span className="ml-2 text-ds-caption text-status-success">Saved</span>}
                                        {state && state !== 'ok' && <span className="ml-2 text-ds-caption text-status-error">{state}</span>}
                                    </td>
                                </tr>
                            );
                        })}
                        {visible.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-fg-muted">Nothing matches that filter.</td></tr>}
                    </tbody>
                </table>
            </div>
            <ShowMore shown={shown.length} total={visible.length} onMore={() => setLimit(l => l + 10)} onAll={() => setLimit(Infinity)} />
        </div>
    );
}
