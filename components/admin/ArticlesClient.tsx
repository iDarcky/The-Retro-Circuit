'use client';

import { useState } from 'react';
import Link from './shell/AdminLink';
import { AdminPage, AdminTitle, Crumbs } from './shell/ui';
import { StatRow, StatTile, chipClass } from './kit/stats';
import { ROW, SortTh, TD, TDN, TableBox, Th } from './kit/table';
import TrafficNote from './kit/traffic';
import { shortDay } from '../../lib/admin/ranges';
import { minutes, num, pct, type Freshness, type WrittenKind } from '../../lib/admin/stats';

export interface ArticleRow {
    path: string; title: string; kind: WrittenKind; label: string; draft: boolean; date: string | null; edited: boolean;
    /** Opened in the last 7 days and since counting began. */
    week: number; all: number;
    /** From our own reading count: openings, how many reached the end, average seconds. */
    opens: number; done: number; secs: number; buys: number;
}

const FILTERS = [['all', 'All'], ['article', 'Articles'], ['guide', 'Buying guides'], ['awards', 'Awards'], ['draft', 'Drafts']] as const;
type Filter = typeof FILTERS[number][0];
const fits = (r: ArticleRow, f: Filter) => (f === 'all' ? true : f === 'draft' ? r.draft : r.kind === f && !r.draft);
type Key = 'title' | 'date' | 'week' | 'all' | 'done' | 'secs' | 'buys';

export default function ArticlesClient({ rows, freshness, readSince, show }: { rows: ArticleRow[]; freshness: Freshness | null; readSince: string | null; show?: string }) {
    const [filter, setFilter] = useState<Filter>(() => FILTERS.find(([k]) => k === show)?.[0] ?? 'all');
    const [sort, setSort] = useState<Key>('week');
    const pick = (f: Filter) => {
        setFilter(f);
        const url = new URL(window.location.href);
        if (f === 'all') url.searchParams.delete('show'); else url.searchParams.set('show', f);
        window.history.replaceState(null, '', url);
    };
    const value = (r: ArticleRow) => (sort === 'title' || sort === 'date' ? 0 : sort === 'done' ? pct(r.done, r.opens) : r[sort]);
    const list = rows.filter(r => fits(r, filter)).sort((a, b) =>
        Number(a.draft) - Number(b.draft)
        || (sort === 'date' ? (b.date ?? '').localeCompare(a.date ?? '') : value(b) - value(a))
        || (sort === 'title' ? 0 : b.all - a.all) || a.title.localeCompare(b.title));
    const count = (f: Filter) => rows.filter(r => fits(r, f)).length;
    const tile = (f: Filter) => ({ on: filter === f, onClick: () => pick(filter === f ? 'all' : f) });
    const n = (v: number) => (v ? num(v) : '·');

    return (
        <AdminPage>
            <Crumbs items={[{ label: 'Hub', href: '/admin' }, { label: 'Articles' }]} />
            <AdminTitle sub="Everything you’ve written, with how many people open and finish it.">Articles</AdminTitle>

            <StatRow>
                <StatTile label="Live articles" value={count('article')} sub="On /news" {...tile('article')} />
                <StatTile label="Drafts" value={count('draft')} tone={count('draft') ? 'warning' : undefined} sub="Not on the site" {...tile('draft')} />
                <StatTile label="Buying guides" value={count('guide')} sub="On /best" {...tile('guide')} />
                <StatTile label="Opens this week" value={num(rows.reduce((a, r) => a + r.week, 0))} sub="Articles, guides and awards" href="/admin/insights?tab=articles" />
            </StatRow>

            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="What to list">
                {FILTERS.map(([k, l]) => (
                    <button key={k} type="button" aria-pressed={filter === k} onClick={() => pick(k)} className={chipClass(filter === k)}>
                        {l} <span className="ml-1 tabular-nums opacity-70">{count(k)}</span>
                    </button>
                ))}
            </div>
            <div className="mt-3 border border-line bg-surface-card">
                <TableBox minWidth={980}>
                    <thead>
                        <tr>
                            <SortTh k="title" sort={sort} onSort={setSort} up>Title</SortTh>
                            <Th>Status</Th>
                            <SortTh k="date" sort={sort} onSort={setSort}>Date</SortTh>
                            <SortTh k="week" sort={sort} onSort={setSort} right>7 days</SortTh>
                            <SortTh k="all" sort={sort} onSort={setSort} right>All time</SortTh>
                            <SortTh k="done" sort={sort} onSort={setSort} right>Finished</SortTh>
                            <SortTh k="secs" sort={sort} onSort={setSort} right>Time</SortTh>
                            <SortTh k="buys" sort={sort} onSort={setSort} right>Buy clicks</SortTh>
                            <Th right><span className="sr-only">Open</span></Th>
                        </tr>
                    </thead>
                    <tbody>
                        {list.map(r => (
                            <tr key={r.path} className={ROW}>
                                <td className={TD}>
                                    <span className="block text-ds-body text-fg">{r.title}</span>
                                    <span className="block text-ds-caption text-fg-muted">{r.label}</span>
                                </td>
                                <td className={`${TD} ${r.draft ? 'text-status-warning' : 'text-status-success'}`}>{r.draft ? 'Draft' : 'Live'}</td>
                                <td className={`${TD} whitespace-nowrap text-fg-secondary`}>{r.date ? <>{shortDay(r.date)}{r.edited && <span className="block text-ds-caption text-fg-muted">Edited</span>}</> : <span className="text-fg-muted">Always up to date</span>}</td>
                                <td className={`${TDN} text-fg`}>{n(r.week)}</td>
                                <td className={`${TDN} text-fg`}>{n(r.all)}</td>
                                <td className={`${TDN} text-fg-secondary`}>{r.opens ? `${pct(r.done, r.opens)}%` : '·'}</td>
                                <td className={`${TDN} text-fg-secondary whitespace-nowrap`}>{r.secs ? minutes(r.secs) : '·'}</td>
                                <td className={`${TDN} text-fg-secondary`}>{n(r.buys)}</td>
                                <td className={`${TD} text-right whitespace-nowrap text-ds-caption`}>
                                    {r.draft && r.kind === 'article' ? (
                                        <Link href={`/admin/preview/articles/${r.path.split('/').pop()}`} className="text-fg-secondary hover:text-fg">Preview →</Link>
                                    ) : !r.draft && (
                                        <>
                                            <a href={r.path} target="_blank" rel="noopener noreferrer" className="mr-4 text-fg-muted hover:text-fg">View ↗</a>
                                            <Link href={`/admin/insights?tab=articles&page=${encodeURIComponent(r.path)}`} className="text-fg-secondary hover:text-fg">See reading →</Link>
                                        </>
                                    )}
                                </td>
                            </tr>
                        ))}
                        {!list.length && <tr><td colSpan={9} className="px-5 py-10 text-center text-fg-muted">Nothing here.</td></tr>}
                    </tbody>
                </TableBox>
            </div>
            <p className="mt-3 text-ds-caption text-fg-muted">
                {readSince ? `Finished and time are counted since ${shortDay(readSince)}.` : 'Finished and time start counting when this admin goes live.'} Drafts are hidden from the live site: to publish one, ask Claude to set it live.
            </p>
            <TrafficNote traffic={freshness} className="mt-2" />
        </AdminPage>
    );
}
