'use client';

import { useState, useMemo } from 'react';
import { addConsoleVendorLink } from '../../app/actions/commerce';
import type { BuyLinkRow } from '../../app/actions/commerce';
import { chipClass } from './kit/stats';
import { ShowMore } from './kit/layout';
import { noAutofill } from './kit/fields';
import { StatusChip, outlineBtn } from './shell/ui';

type Filter = 'urgent' | 'published' | 'all';

export default function BuyLinkWorklistClient({ rows }: { rows: BuyLinkRow[] }) {
    const [filter, setFilter] = useState<Filter>('urgent');
    const [draft, setDraft] = useState<Record<string, { url: string; label: string }>>({});
    const [saving, setSaving] = useState<string | null>(null);
    const [saved, setSaved] = useState<Record<string, number>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [limit, setLimit] = useState(10);

    const visible = useMemo(() => {
        if (filter === 'all') return rows;
        if (filter === 'published') return rows.filter((r) => r.status === 'published');
        return rows.filter((r) => r.status === 'published' && !r.has_asin && r.vendor_count === 0);
    }, [rows, filter]);

    const urgentCount = rows.filter(
        (r) => r.status === 'published' && !r.has_asin && r.vendor_count === 0
    ).length;

    const save = async (row: BuyLinkRow) => {
        const d = draft[row.console_id];
        if (!d?.url) return;
        setSaving(row.console_id);
        setErrors((e) => ({ ...e, [row.console_id]: '' }));

        const res = await addConsoleVendorLink(row.console_id, d.url, d.label || '');
        setSaving(null);

        if (!res.success) {
            setErrors((e) => ({ ...e, [row.console_id]: res.message || 'Failed' }));
            return;
        }
        setSaved((s) => ({ ...s, [row.console_id]: (s[row.console_id] ?? row.vendor_count) + 1 }));
        setDraft((d2) => ({ ...d2, [row.console_id]: { url: '', label: '' } }));
    };

    const TABS: { key: Filter; label: string; n: number }[] = [
        { key: 'urgent', label: 'No buy path', n: urgentCount },
        { key: 'published', label: 'Published', n: rows.filter((r) => r.status === 'published').length },
        { key: 'all', label: 'All', n: rows.length },
    ];

    const input = 'h-10 bg-surface-raised border border-line px-3 text-ds-body text-fg placeholder:text-fg-muted hover:border-line-strong focus:outline-none focus:border-fg-secondary';
    return (
        <div>
            <div className="flex flex-wrap gap-1.5 mb-3">
                {TABS.map((t) => (
                    <button key={t.key} type="button" onClick={() => { setFilter(t.key); setLimit(10); }} className={chipClass(filter === t.key)} aria-pressed={filter === t.key}>
                        {t.label} <span className="tabular-nums opacity-70">{t.n}</span>
                    </button>
                ))}
            </div>

            <ul className="border border-line bg-surface-card divide-y divide-line">
                {visible.slice(0, limit).map((row) => {
                    const count = saved[row.console_id] ?? row.vendor_count;
                    const d = draft[row.console_id] || { url: '', label: '' };
                    const err = errors[row.console_id];
                    return (
                        <li key={row.console_id} className="p-4">
                            <div className="flex flex-wrap items-center gap-3 mb-3">
                                <a href={`/admin/consoles/${row.slug}`} className="text-ds-body font-semibold text-fg hover:text-page-2 truncate">
                                    {row.brand ? `${row.brand} ` : ''}{row.name}
                                </a>
                                <StatusChip status={row.status} />
                                <span className="ml-auto flex items-center gap-3 text-ds-caption">
                                    <span className={row.has_asin ? 'text-status-success' : 'text-fg-muted'}>{row.has_asin ? 'Has ASIN' : 'No ASIN'}</span>
                                    <span className={count > 0 ? 'text-status-success' : 'text-status-error'}>{count} shop link{count === 1 ? '' : 's'}</span>
                                </span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <input type="search" {...noAutofill} aria-label={`Product link for ${row.name}`} value={d.url}
                                    onChange={(e) => setDraft((s) => ({ ...s, [row.console_id]: { ...d, url: e.target.value } }))}
                                    placeholder="https://  full product link, no affiliate tags" className={`${input} flex-1 min-w-[240px]`} />
                                <input type="search" {...noAutofill} aria-label={`Label for ${row.name}`} value={d.label}
                                    onChange={(e) => setDraft((s) => ({ ...s, [row.console_id]: { ...d, label: e.target.value } }))}
                                    placeholder="Label, e.g. AliExpress" className={`${input} w-[200px]`} />
                                <button type="button" onClick={() => save(row)} disabled={!d.url || saving === row.console_id} className={`${outlineBtn} h-10 disabled:opacity-40`}>
                                    {saving === row.console_id ? 'Saving…' : 'Add link'}
                                </button>
                            </div>
                            {err && <p className="mt-2 text-ds-caption text-status-error">{err}</p>}
                        </li>
                    );
                })}
                {visible.length === 0 && <li className="p-8 text-center text-ds-label text-fg-muted">Nothing here.</li>}
            </ul>
            <ShowMore shown={Math.min(limit, visible.length)} total={visible.length} onMore={() => setLimit(l => l + 10)} onAll={() => setLimit(Infinity)} />
        </div>
    );
}
