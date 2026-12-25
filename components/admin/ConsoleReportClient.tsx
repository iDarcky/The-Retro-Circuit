'use client';

import { useMemo, useState } from 'react';
import Link from './shell/AdminLink';
import { BadgeCheck, Search } from 'lucide-react';
import { BarList, Panel, PanelLink, chipClass } from './kit/stats';
import { SplitBar } from './kit/charts';
import { Gaps, MoreRows, ROW, SortTh, TD, TDN, TableBox, Th, Thumb, YOUR_CHECK } from './kit/table';
import { noAutofill } from './kit/fields';
import TrafficNote from './kit/traffic';
import { adminInputClass } from './shell/ui';
import { makeRange } from '../../lib/admin/ranges';
import {
    GOALS, doneState, lacksLink, missingFor, needsNoLink, num, pageTitles, pageVisitors, pct, popularConsoles,
    type AdminStats, type CatalogueRow, type PopularRow,
} from '../../lib/admin/stats';

const FILTERS = [
    ['all', 'All'], ['done', 'Done'], ['check', 'Only needs your check'], ['link', 'No buy link'], ['amazon', 'No Amazon'], ['ali', 'No AliExpress'],
    ['photo', 'No photo'], ['price', 'No price'], ['unchecked', 'Not checked'], ['old', 'Discontinued'],
] as const;
type Filter = typeof FILTERS[number][0];
type Key = 'name' | 'v7' | 'v30' | 'all' | 'clicks';

const sold = (c: CatalogueRow) => c.release !== 'discontinued';
const matches: Record<Filter, (c: CatalogueRow) => boolean> = {
    all: () => true,
    done: c => doneState(c) === 'done',
    check: c => doneState(c) === 'check',
    link: lacksLink,
    amazon: c => sold(c) && !c.hasAmazon && !c.notOnAmazon,
    ali: c => sold(c) && !c.hasAliExpress && !c.notOnAliExpress,
    photo: c => !c.hasPhoto,
    price: c => !c.hasPrice,
    unchecked: c => !c.checkedAt,
    old: c => !sold(c),
};

/** Has a link there, doesn't, or needs none (discontinued, or marked as not sold there). */
function Shop({ c, has, notSold }: { c: CatalogueRow; has: boolean; notSold: boolean }) {
    const [dot, word] = has ? ['bg-status-success', 'Yes'] : notSold || !sold(c) ? ['bg-line-strong', 'Not needed'] : ['bg-status-warning', 'Missing'];
    return (
        <span className={`inline-flex items-center gap-2 whitespace-nowrap ${has ? 'text-fg' : 'text-fg-muted'}`} title={!has && !sold(c) ? 'Discontinued' : !has && notSold ? 'Marked as not sold there' : undefined}>
            <span className={`w-2 h-2 rounded-full ${dot}`} aria-hidden="true" />{word}
        </span>
    );
}

/** One of the four things a console needs, and how many have it. Click it to list the ones that don't. */
function Health({ label, has, of, on, onClick, words }: { label: string; has: number; of: number; on: boolean; onClick: () => void; words: string }) {
    const full = has === of;
    return (
        <button type="button" onClick={onClick} aria-pressed={on} disabled={full}
            className={`relative -ml-px -mt-px border bg-surface-card p-4 text-left ${on ? 'border-page z-[1]' : 'border-line'} ${full ? 'cursor-default' : 'hover:bg-surface-raised'}`}>
            <span className="flex items-baseline justify-between gap-3">
                <span className="text-ds-label font-normal text-fg-secondary">{label}</span>
                <span className="font-mono text-ds-caption tabular-nums text-fg-muted">{pct(has, of)}%</span>
            </span>
            <span className="block mt-1.5 text-[24px] leading-none font-semibold tabular-nums text-fg">{num(has)} <span className="text-ds-label font-normal text-fg-muted">of {num(of)}</span></span>
            <span className="block mt-3 h-1.5 bg-surface-raised" aria-hidden="true"><span className={`block h-full ${full ? 'bg-status-success' : 'bg-page'}`} style={{ width: `${(has / Math.max(1, of)) * 100}%` }} /></span>
            <span className="block mt-2 text-ds-caption text-fg-muted">{full ? 'All of them' : words}</span>
        </button>
    );
}

export default function ConsoleReportClient({ stats, consoles, show }: { stats: AdminStats; consoles: CatalogueRow[]; show?: string }) {
    const start: Filter = FILTERS.find(([k]) => k === show)?.[0] ?? 'all';
    const [filter, setFilter] = useState<Filter>(start);
    const [q, setQ] = useState('');
    const [sort, setSort] = useState<Key>('v30');
    const [limit, setLimit] = useState(25);
    const month = useMemo(() => makeRange('30', stats.today), [stats.today]);
    const rows = useMemo(() => popularConsoles(consoles, stats, month), [consoles, stats, month]);
    const titles = useMemo(() => pageTitles(stats, consoles), [stats, consoles]);

    const pick = (f: Filter, jump = false) => {
        setFilter(f);
        setLimit(25);
        const url = new URL(window.location.href);
        if (f === 'all') url.searchParams.delete('show'); else url.searchParams.set('show', f);
        window.history.replaceState(null, '', url);
        if (jump) document.getElementById('all-consoles')?.scrollIntoView({ block: 'start' });
    };
    const list = useMemo(() => {
        const s = q.trim().toLowerCase();
        const value = (r: PopularRow) => (sort === 'name' ? 0 : r[sort]);
        return rows.filter(r => matches[filter](r.c) && (!s || r.name.toLowerCase().includes(s) || (r.c.brand ?? '').toLowerCase().includes(s)))
            .sort((a, b) => value(b) - value(a) || (sort === 'name' ? 0 : b.all - a.all) || a.name.localeCompare(b.name));
    }, [rows, filter, q, sort]);

    const count = (f: Filter) => consoles.filter(matches[f]).length;
    const total = consoles.length;
    const states = { done: 0, check: 0, link: 0, fields: 0 };
    for (const c of consoles) states[doneState(c)]++;
    const checked = consoles.filter(c => c.checkedAt).length;
    const pages = (stats.traffic?.pages ?? []).map(p => [p.path, pageVisitors(p, month)] as [string, number]).filter(p => p[1]).sort((a, b) => b[1] - a[1]).slice(0, 10);
    const pathOf = new Map(pages.map(([p]) => [titles.get(p) ?? p, p]));
    const toggle = (f: Filter) => pick(filter === f ? 'all' : f, filter !== f);

    return (
        <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Panel title="Consoles done">
                    <p className="text-[40px] leading-none font-semibold tabular-nums text-fg">{states.done} <span className="text-ds-body-lg font-normal text-fg-secondary">of {total}</span></p>
                    <div className="mt-5">
                        <SplitBar parts={[
                            { name: 'Done', value: states.done, colour: 'var(--status-success)' },
                            { name: 'Only needs your check', value: states.check, colour: 'var(--page)' },
                            { name: 'Needs a buy link', value: states.link, colour: 'var(--status-warning)' },
                            ...(states.fields ? [{ name: 'Needs a photo or price', value: states.fields, colour: 'var(--status-error)' }] : []),
                        ]} />
                    </div>
                    <p className="mt-5 text-ds-label font-normal text-fg-secondary">
                        Done means a photo, a price, a buy link and your check. Open a console and press “Mark as checked, next”. The first goal is {GOALS.consolesChecked} checked.
                    </p>
                </Panel>
                <div className="grid grid-cols-2 pl-px pt-px content-stretch">
                    <Health label="Photo" has={total - count('photo')} of={total} on={filter === 'photo'} onClick={() => toggle('photo')} words={`${count('photo')} without`} />
                    <Health label="Price" has={total - count('price')} of={total} on={filter === 'price'} onClick={() => toggle('price')} words={`${count('price')} without`} />
                    <Health label="Buy link" has={total - count('link')} of={total} on={filter === 'link'} onClick={() => toggle('link')} words={`${count('link')} only open an Amazon search`} />
                    <Health label="Checked by hand" has={checked} of={total} on={filter === 'unchecked'} onClick={() => toggle('unchecked')} words={`${total - checked} waiting for you`} />
                </div>
            </div>

            <Panel title="All consoles" id="all-consoles" className="mt-4" flush action={<PanelLink href="/admin/insights?tab=consoles">What moved this week</PanelLink>}>
                <div className="flex flex-wrap items-center gap-2 p-5">
                    <label className="relative block w-full sm:w-64">
                        <span className="sr-only">Search consoles</span>
                        <Search size={16} strokeWidth={1.5} className="absolute left-3 top-2.5 text-fg-muted pointer-events-none" aria-hidden="true" />
                        <input type="search" {...noAutofill} value={q} placeholder="Search consoles" onChange={e => { setQ(e.target.value); setLimit(25); }} className={`${adminInputClass} h-9 pl-9`} />
                    </label>
                    {FILTERS.filter(([k]) => k === filter || !['photo', 'price', 'unchecked'].includes(k)).map(([k, l]) => (
                        <button key={k} type="button" aria-pressed={filter === k} onClick={() => pick(k)} className={chipClass(filter === k)}>
                            {l} <span className="ml-1 tabular-nums opacity-70">{count(k)}</span>
                        </button>
                    ))}
                </div>
                <TableBox minWidth={980}>
                    <thead>
                        <tr className="border-t border-line">
                            <SortTh k="name" sort={sort} onSort={setSort} up>Console</SortTh>
                            <Th>Amazon</Th>
                            <Th>AliExpress</Th>
                            <SortTh k="v7" sort={sort} onSort={setSort} right>7 days</SortTh>
                            <SortTh k="v30" sort={sort} onSort={setSort} right>30 days</SortTh>
                            <SortTh k="all" sort={sort} onSort={setSort} right>All time</SortTh>
                            <SortTh k="clicks" sort={sort} onSort={setSort} right>Buy clicks</SortTh>
                            <Th>Still needs</Th>
                        </tr>
                    </thead>
                    <tbody>
                        {list.slice(0, limit).map(r => {
                            const needs = [...missingFor(r.c), ...(r.c.checkedAt ? [] : [YOUR_CHECK])];
                            return (
                                <tr key={r.c.id} className={ROW}>
                                    <td className={TD}>
                                        <Link href={`/admin/consoles/${r.c.slug}`} className="flex items-center gap-3 text-ds-body text-fg hover:text-page-2">
                                            <Thumb src={r.c.image} size={36} /> <span>{r.name}</span>
                                            {r.c.checkedAt && <BadgeCheck size={15} className="text-status-success shrink-0" aria-label="Checked by hand" />}
                                        </Link>
                                    </td>
                                    <td className={TD}><Shop c={r.c} has={r.c.hasAmazon} notSold={r.c.notOnAmazon} /></td>
                                    <td className={TD}><Shop c={r.c} has={r.c.hasAliExpress} notSold={r.c.notOnAliExpress} /></td>
                                    {(['v7', 'v30', 'all', 'clicks'] as const).map(k => (
                                        <td key={k} className={`${TDN} ${sort === k ? 'text-fg' : 'text-fg-secondary'}`}>{r[k] ? num(r[k]) : '·'}</td>
                                    ))}
                                    <td className={TD}>{needs.length ? <Gaps list={needs} /> : <span className="text-status-success">{needsNoLink(r.c) ? 'Done, no link needed' : 'Done'}</span>}</td>
                                </tr>
                            );
                        })}
                        {!list.length && <tr><td colSpan={8} className="px-5 py-8 text-center text-fg-muted">No console matches.</td></tr>}
                    </tbody>
                </TableBox>
                <MoreRows shown={limit} total={list.length} onMore={() => setLimit(l => l + 25)} />
            </Panel>

            <Panel title="Most visited pages" className="mt-4" action="Whole site, last 30 days">
                <BarList rows={pages.map(([p, n]) => [titles.get(p) ?? p, n])} empty="No visitor numbers yet."
                    note={t => <span className="block mt-1 font-mono text-ds-caption text-fg-muted truncate">{pathOf.get(t)}</span>} />
            </Panel>
            <TrafficNote traffic={stats.traffic} className="mt-6" />
        </>
    );
}
