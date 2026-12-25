'use client';

import { useMemo, useState } from 'react';
import Link from './shell/AdminLink';
import { Meter, TrendLine } from './kit/charts';
import { MoreRows, ROW, SortTh, TD, TDN, TableBox, Th, Thumb } from './kit/table';
import { Quiet } from './kit/stats';
import { num, type PopularRow } from '../../lib/admin/stats';

type Key = 'shown' | 'v7' | 'v30' | 'all' | 'clicks';

/** How far a console moved up or down the 7-day list since the week before. */
function Move({ r }: { r: PopularRow }) {
    if (r.fresh) return <span className="text-page-2">New</span>;
    if (r.moved == null) return null;
    if (r.moved === 0) return <span className="text-fg-muted" aria-label="Same place as the week before">=</span>;
    const up = r.moved > 0;
    return <span className={up ? 'text-status-success' : 'text-status-error'} aria-label={`${up ? 'Up' : 'Down'} ${Math.abs(r.moved)} since the week before`}>{up ? '▲' : '▼'} {Math.abs(r.moved)}</span>;
}

/**
 * Consoles by visitors, with buy clicks beside them (owner, 2026-12-25). Any number column
 * sorts. When the dates at the top are picked by hand, they get a column of their own.
 */
export default function PopularConsoles({ rows, first, picked = null, start = 9, hasVisitors }: {
    rows: PopularRow[];
    /** The column to sort by to begin with: follows the date chips. */
    first: Key;
    /** Heading of the extra column for picked dates or one day. */
    picked?: string | null; start?: number; hasVisitors: boolean;
}) {
    const wanted: Key = picked ? 'shown' : first;
    const [sort, setSort] = useState<Key>(wanted);
    const [seen, setSeen] = useState(wanted);
    if (seen !== wanted) { setSeen(wanted); setSort(wanted); }
    const [limit, setLimit] = useState(start);
    const by: Key = !hasVisitors ? 'clicks' : sort === 'shown' && !picked ? 'v7' : sort;

    const list = useMemo(() => [...rows].sort((a, b) => b[by] - a[by] || b.v7 - a.v7 || b.all - a.all || b.clicks - a.clicks || a.name.localeCompare(b.name)), [rows, by]);
    const max = Math.max(1, list[0]?.[by] ?? 1);
    if (!rows.length) return <div className="p-5"><Quiet>No live consoles yet.</Quiet></div>;

    const cell = (k: Key, v: number) => <td className={`${TDN} ${by === k ? 'text-fg' : 'text-fg-secondary'}`}>{v ? num(v) : '·'}</td>;
    return (
        <>
            <TableBox minWidth={picked ? 780 : 700}>
                <thead>
                    <tr>
                        <Th className="w-20">#</Th>
                        <Th>Console</Th>
                        <Th className="w-28">Trend, 2 weeks</Th>
                        {picked && <SortTh k="shown" sort={by} onSort={setSort} right>{picked}</SortTh>}
                        <SortTh k="v7" sort={by} onSort={setSort} right>7 days</SortTh>
                        <SortTh k="v30" sort={by} onSort={setSort} right>30 days</SortTh>
                        <SortTh k="all" sort={by} onSort={setSort} right>All time</SortTh>
                        <SortTh k="clicks" sort={by} onSort={setSort} right>Buy clicks</SortTh>
                    </tr>
                </thead>
                <tbody>
                    {list.slice(0, limit).map((r, i) => (
                        <tr key={r.c.id} className={ROW}>
                            <td className={`${TD} font-mono text-ds-caption tabular-nums whitespace-nowrap`}>
                                <span className="inline-block w-6 text-fg-secondary">{i + 1}</span>{by === 'v7' && <Move r={r} />}
                            </td>
                            <td className={TD}>
                                <span className="flex items-center gap-3">
                                    <Thumb src={r.c.image} />
                                    <span className="min-w-0 flex-1">
                                        <Link href={`/admin/consoles/${r.c.slug}`} className="block text-ds-body text-fg hover:text-page-2">{r.name}</Link>
                                        <Meter share={(r[by] / max) * 100} className="h-1 mt-1.5" />
                                    </span>
                                </span>
                            </td>
                            <td className={TD}><TrendLine values={r.trend} label={`Visitors over 2 weeks: ${r.trend.join(', ')}`} /></td>
                            {picked && cell('shown', r.shown)}
                            {cell('v7', r.v7)}{cell('v30', r.v30)}{cell('all', r.all)}{cell('clicks', r.clicks)}
                        </tr>
                    ))}
                </tbody>
            </TableBox>
            {start > 9 && <MoreRows shown={limit} total={list.length} onMore={() => setLimit(l => l + 25)} />}
        </>
    );
}
