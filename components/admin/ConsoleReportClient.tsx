'use client';

import { useMemo, useState } from 'react';
import Link from './shell/AdminLink';
import { BadgeCheck } from 'lucide-react';
import type { ConsoleReportRow } from '../../app/actions/admin-hub';
import { StatusChip } from './shell/ui';
import { ShowMore } from './kit/layout';
import { chipClass } from './kit/stats';

type Filter = 'all' | 'done' | 'not_done' | 'draft';
const FILTERS: [Filter, string][] = [['all', 'All'], ['done', 'Done'], ['not_done', 'Published, not done'], ['draft', 'Drafts']];

/** Consoles by visits, with the checked mark and what is missing. */
export default function ConsoleReportClient({ rows }: { rows: ConsoleReportRow[] }) {
    const [filter, setFilter] = useState<Filter>('all');
    const [shown, setShown] = useState(25);
    const list = useMemo(() => rows.filter(r =>
        filter === 'all' ? true
            : filter === 'draft' ? r.status !== 'published'
                : filter === 'done' ? r.status === 'published' && r.missing.length === 0
                    : r.status === 'published' && r.missing.length > 0), [rows, filter]);
    const count = (f: Filter) => rows.filter(r =>
        f === 'all' ? true : f === 'draft' ? r.status !== 'published'
            : f === 'done' ? r.status === 'published' && r.missing.length === 0
                : r.status === 'published' && r.missing.length > 0).length;

    return (
        <section className="mt-8">
            <div className="flex flex-wrap gap-2 mb-3">
                {FILTERS.map(([f, label]) => (
                    <button key={f} type="button" className={chipClass(filter === f)} aria-pressed={filter === f}
                        onClick={() => { setFilter(f); setShown(25); }}>
                        {label} <span className="ml-1 tabular-nums text-fg-muted">{count(f)}</span>
                    </button>
                ))}
            </div>
            <div className="border border-line bg-surface-card overflow-x-auto">
                <table className="w-full text-ds-label font-normal">
                    <thead>
                        <tr className="bg-surface-raised text-ds-caption text-fg-muted text-left">
                            <th className="px-4 py-2 font-normal">Console</th>
                            <th className="px-4 py-2 font-normal">Status</th>
                            <th className="px-4 py-2 font-normal text-right">Visits</th>
                            <th className="px-4 py-2 font-normal text-right">From search</th>
                            <th className="px-4 py-2 font-normal">Missing</th>
                        </tr>
                    </thead>
                    <tbody>
                        {list.slice(0, shown).map(r => (
                            <tr key={r.id} className="border-t border-line hover:bg-surface-raised">
                                <td className="px-4 py-2.5">
                                    <Link href={`/admin/consoles/${r.slug}`} className="inline-flex items-center gap-1.5 text-fg hover:underline underline-offset-2">
                                        {r.brand && <span className="text-fg-muted">{r.brand}</span>} {r.name}
                                        {r.checked && <BadgeCheck size={15} className="text-status-success shrink-0" aria-label="Checked by hand" />}
                                    </Link>
                                </td>
                                <td className="px-4 py-2.5"><StatusChip status={r.status} /></td>
                                <td className="px-4 py-2.5 text-right tabular-nums">{r.views}</td>
                                <td className="px-4 py-2.5 text-right tabular-nums text-fg-secondary">{r.fromSearch}</td>
                                <td className="px-4 py-2.5 text-fg-secondary">
                                    {r.missing.length === 0 ? <span className="text-status-success">Done</span> : r.missing.join(', ')}
                                </td>
                            </tr>
                        ))}
                        {list.length === 0 && (
                            <tr><td colSpan={5} className="px-4 py-6 text-fg-muted">Nothing here.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
            <ShowMore shown={shown} total={list.length} step={25} onMore={() => setShown(s => s + 25)} onAll={() => setShown(list.length)} />
        </section>
    );
}
