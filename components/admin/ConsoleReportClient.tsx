'use client';

import { useMemo, useState } from 'react';
import Link from './shell/AdminLink';
import { BadgeCheck, Check, X } from 'lucide-react';
import type { ConsoleReportRow } from '../../app/actions/admin-hub';
import { StatusChip } from './shell/ui';
import { ShowMore } from './kit/layout';
import { chipClass } from './kit/stats';

type Filter = 'all' | 'done' | 'not_done' | 'no_amazon' | 'no_ali' | 'draft';
const FILTERS: [Filter, string][] = [
    ['all', 'All'], ['done', 'Done'], ['not_done', 'Published, not done'],
    ['no_amazon', 'No Amazon button'], ['no_ali', 'No AliExpress button'], ['draft', 'Drafts'],
];

/** Published and still sold: the consoles that should have shop buttons. */
const sellable = (r: ConsoleReportRow) => r.status === 'published' && !r.discontinued;
const matches = (r: ConsoleReportRow, f: Filter) =>
    f === 'all' ? true
        : f === 'draft' ? r.status !== 'published'
            : f === 'done' ? r.status === 'published' && r.missing.length === 0
                : f === 'not_done' ? r.status === 'published' && r.missing.length > 0
                    : f === 'no_amazon' ? sellable(r) && !r.hasAmazon && !r.notOnAmazon
                        : sellable(r) && !r.hasAliExpress && !r.notOnAliExpress;

/** Has it, doesn't, or doesn't need it (drafts, discontinued, marked not sold there). */
function Shop({ row, has, notSold }: { row: ConsoleReportRow; has: boolean; notSold: boolean }) {
    if (has) return <Check size={16} className="inline text-status-success" aria-label="Yes" />;
    if (notSold) return <span className="text-fg-muted" title="Marked as not sold there">–</span>;
    if (!sellable(row)) return <span className="text-fg-muted" title={row.discontinued ? 'Discontinued' : 'Draft'}>–</span>;
    return <X size={16} className="inline text-status-warning" aria-label="Missing" />;
}

/** Consoles by visits, with the checked mark and what is missing. */
export default function ConsoleReportClient({ rows, days }: { rows: ConsoleReportRow[]; days: number }) {
    const [filter, setFilter] = useState<Filter>('all');
    const [shown, setShown] = useState(25);
    const list = useMemo(() => rows.filter(r => matches(r, filter)), [rows, filter]);
    const count = (f: Filter) => rows.filter(r => matches(r, f)).length;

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
                            <th className="px-4 py-2 font-normal text-center">Amazon</th>
                            <th className="px-4 py-2 font-normal text-center">AliExpress</th>
                            <th className="px-4 py-2 font-normal text-right whitespace-nowrap">Visitors, {days} days</th>
                            <th className="px-4 py-2 font-normal text-right whitespace-nowrap">Since 22 Nov</th>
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
                                <td className="px-4 py-2.5 text-center"><Shop row={r} has={r.hasAmazon} notSold={r.notOnAmazon} /></td>
                                <td className="px-4 py-2.5 text-center"><Shop row={r} has={r.hasAliExpress} notSold={r.notOnAliExpress} /></td>
                                <td className="px-4 py-2.5 text-right tabular-nums">{r.views ?? '–'}</td>
                                <td className="px-4 py-2.5 text-right tabular-nums text-fg-secondary">{r.viewsAllTime ?? '–'}</td>
                                <td className="px-4 py-2.5 text-fg-secondary">
                                    {r.missing.length === 0 ? <span className="text-status-success">Done</span> : r.missing.join(', ')}
                                </td>
                            </tr>
                        ))}
                        {list.length === 0 && (
                            <tr><td colSpan={7} className="px-4 py-6 text-fg-muted">Nothing here.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
            <ShowMore shown={shown} total={list.length} step={25} onMore={() => setShown(s => s + 25)} onAll={() => setShown(list.length)} />
        </section>
    );
}
