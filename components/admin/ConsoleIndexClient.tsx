'use client';

import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { bulkSetConsoleStatus } from '../../app/actions/dashboard';
import { deleteConsole } from '@/app/actions';
import type { Manufacturer } from '@/lib/types';
import Link from './shell/AdminLink';
import NewConsoleDialog from './NewConsoleDialog';
import { AdminPage, AdminTitle, Crumbs, StatusChip, adminInputClass, mainBtn, outlineBtn } from './shell/ui';
import { SelectControl, noAutofill } from './kit/fields';
import { StatRow, StatTile, chipClass } from './kit/stats';
import { Meter } from './kit/charts';
import { Gaps, MoreRows, ROW, SortTh, TD, TDN, TableBox, Th, Thumb } from './kit/table';
import TrafficNote from './kit/traffic';
import { NO_NUMBERS, fullName, inBacklog, missingFor, num, readyToPublish, type CatalogueRow, type Numbers } from '../../lib/admin/stats';

const STATUSES = [['ALL', 'All'], ['PUBLISHED', 'Published'], ['DRAFT', 'Drafts'], ['REVIEW', 'Review'], ['ARCHIVED', 'Archived']] as const;
type Status = typeof STATUSES[number][0];
const GAPS = [
    ['ALL', 'Any'], ['READY', 'Ready to publish'], ['NO_IMAGE', 'No photo'], ['NO_PRICE', 'No price'], ['NO_VARIANT', 'No variant'], ['UNCHECKED', 'Not checked'], ['CHECKED', 'Checked'],
] as const;
type Gap = typeof GAPS[number][0];
const SORTS = [['VISITORS', 'Most visited'], ['CLICKS', 'Most buy clicks'], ['NAME', 'Name A to Z'], ['UPDATED', 'Recently edited'], ['BRAND', 'Brand'], ['READINESS', 'Least complete'], ['YEAR', 'Newest first']] as const;
type Sort = typeof SORTS[number][0];
const RELEASES = [['ALL', 'Any release state'], ['released', 'Released'], ['upcoming', 'Upcoming'], ['rumoured', 'Rumoured'], ['discontinued', 'Discontinued']] as const;

const statusOf = (c: CatalogueRow) => c.status.toUpperCase() as Status;
/* The photo is what blocks publishing, so archived consoles never count towards these. */
const hasGap: Record<Gap, (c: CatalogueRow) => boolean> = {
    ALL: () => true,
    READY: readyToPublish,
    NO_IMAGE: c => c.status !== 'archived' && !c.hasPhoto,
    NO_PRICE: c => c.status !== 'archived' && c.hasVariant && !c.hasPrice,
    NO_VARIANT: c => c.status !== 'archived' && !c.hasVariant,
    UNCHECKED: c => !c.checkedAt,
    CHECKED: c => !!c.checkedAt,
};
const oneOf = <T extends string>(list: readonly (readonly [T, string])[], v: string | null, fallback: T): T => list.find(([k]) => k.toUpperCase() === (v ?? '').toUpperCase())?.[0] ?? fallback;
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/Bucharest' }) : '·');

/** Every console, live or not, with what it lacks and how many people visit it. */
export default function ConsoleIndexClient({ consoles, numbers, manufacturers }: { consoles: CatalogueRow[]; numbers: Numbers; manufacturers: Manufacturer[] }) {
    const router = useRouter();
    // The hub links straight to a gap: /admin/consoles?gap=NO_IMAGE.
    const params = useSearchParams();
    const [f, setF] = useState(() => ({
        status: oneOf(STATUSES, params.get('status'), 'ALL'), gap: oneOf(GAPS, params.get('gap'), 'ALL'), sort: oneOf(SORTS, params.get('sort'), 'VISITORS'),
        release: oneOf(RELEASES, params.get('release'), 'ALL') as string, brand: params.get('brand') || 'ALL', q: params.get('q') || '',
    }));
    const [limit, setLimit] = useState(25);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [bulkBusy, setBulkBusy] = useState(false);
    // ?new=1 (from the hub's "New console") opens the dialog straight away.
    const [creating, setCreating] = useState(params.get('new') === '1');

    /* The filters live in the address, so opening a console and pressing Back lands you where you
     * were. replaceState rather than the router: nothing needs loading again for a filter. */
    const set = (patch: Partial<typeof f>) => {
        const next = { ...f, ...patch };
        setF(next);
        setLimit(25);
        const url = new URL(window.location.href);
        const put = (k: string, v: string, none: string) => (v && v !== none ? url.searchParams.set(k, v) : url.searchParams.delete(k));
        put('status', next.status, 'ALL'); put('gap', next.gap, 'ALL'); put('brand', next.brand, 'ALL'); put('release', next.release, 'ALL');
        put('sort', next.sort, 'VISITORS'); put('q', next.q.trim(), ''); url.searchParams.delete('new');
        window.history.replaceState(null, '', url);
    };

    const of = (c: CatalogueRow) => numbers.bySlug[c.slug] ?? NO_NUMBERS;
    // Chip counts follow the chosen brand, and the gap chips the status too: "12 drafts without
    // a photo" is the useful number, not 12 across the whole catalogue.
    const inBrand = f.brand === 'ALL' ? consoles : consoles.filter(c => c.brand === f.brand);
    const inStatus = f.status === 'ALL' ? inBrand : inBrand.filter(c => statusOf(c) === f.status);
    const brands = useMemo(() => Array.from(new Set(consoles.map(c => c.brand).filter(Boolean) as string[])).sort((a, b) => a.localeCompare(b)), [consoles]);
    const s = f.q.trim().toLowerCase();
    const list = inStatus
        .filter(c => hasGap[f.gap](c) && (f.release === 'ALL' || c.release === f.release) && (!s || fullName(c).toLowerCase().includes(s) || c.slug.includes(s)))
        .sort((a, b) => {
            const byName = a.name.localeCompare(b.name);
            const byYear = (b.firstRelease ?? '').localeCompare(a.firstRelease ?? '');
            switch (f.sort) {
                case 'VISITORS': return of(b).v30 - of(a).v30 || of(b).all - of(a).all || byYear || byName;
                case 'CLICKS': return of(b).clicks - of(a).clicks || of(b).v30 - of(a).v30 || byName;
                case 'UPDATED': return (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '');
                case 'BRAND': return (a.brand ?? '').localeCompare(b.brand ?? '') || byName;
                case 'READINESS': return missingFor(b).length - missingFor(a).length || byName;
                case 'YEAR': return byYear || byName;
                default: return byName;
            }
        });
    const rows = list.slice(0, limit);
    const max = Math.max(1, ...consoles.map(c => of(c).v30));

    // Selection only ever means rows on screen: changing the filter drops the rest.
    const picked = rows.filter(c => selected.has(c.id)).map(c => c.id);
    const allPicked = rows.length > 0 && picked.length === rows.length;
    const toggle = (ids: string[], on: boolean) => setSelected(prev => {
        const next = new Set(prev);
        for (const id of ids) if (on) next.add(id); else next.delete(id);
        return next;
    });

    const runBulk = async (status: 'draft' | 'published' | 'archived') => {
        if (!picked.length) return;
        if (status !== 'draft' && !confirm(`${status === 'published' ? 'Publish' : 'Archive'} ${picked.length} console${picked.length > 1 ? 's' : ''}?`)) return;
        setBulkBusy(true);
        const res = await bulkSetConsoleStatus(picked, status);
        setBulkBusy(false);
        if (!res.success && res.message) alert(res.message);
        else if (res.failed.length > 0) alert(`${res.updated} updated, ${res.failed.length} failed.`);
        setSelected(new Set());
        router.refresh();
    };
    const remove = async (c: CatalogueRow) => {
        if (!confirm(`Delete the draft "${c.name}" and its variants? This cannot be undone.`)) return;
        const res = await deleteConsole(c.id);
        if (res.success) router.refresh(); else alert(`Could not delete: ${res.message}`);
    };

    const total = (test: (c: CatalogueRow) => boolean) => consoles.filter(test).length;
    const noPhoto = total(c => inBacklog(c) && !c.hasPhoto);
    /** A tile shows its list; pressing it again shows everything. */
    const tile = (status: Status, gap: Gap) => {
        const on = f.status === status && f.gap === gap;
        return { on, onClick: () => set(on ? { status: 'ALL', gap: 'ALL' } : { status, gap }) };
    };
    const sortBy = (k: Sort) => set({ sort: k });
    const filtered = f.brand !== 'ALL' || f.gap !== 'ALL' || f.release !== 'ALL' || f.status !== 'ALL' || !!s;

    return (
        <AdminPage>
            <Crumbs items={[{ label: 'Hub', href: '/admin' }, { label: 'Consoles' }]} />
            <AdminTitle sub="Everything in the catalogue, live or not." actions={<button type="button" className={mainBtn} onClick={() => setCreating(true)}>New console</button>}>Consoles</AdminTitle>

            <StatRow cols={5}>
                <StatTile label="Published" value={num(total(c => c.status === 'published'))} sub="On the site" {...tile('PUBLISHED', 'ALL')} />
                <StatTile label="Drafts" value={num(total(c => c.status === 'draft'))} sub="Not on the site yet" {...tile('DRAFT', 'ALL')} />
                <StatTile label="Ready to publish" value={num(total(readyToPublish))} tone={total(readyToPublish) ? 'success' : 'muted'} sub="Drafts with nothing missing" {...tile('ALL', 'READY')} />
                <StatTile label="No photo" value={num(noPhoto)} tone={noPhoto ? 'warning' : 'success'} sub="Blocks publishing" {...tile('ALL', 'NO_IMAGE')} />
                <StatTile label="Not checked" value={num(total(c => c.status === 'published' && !c.checkedAt))} sub="Published ones" {...tile('PUBLISHED', 'UNCHECKED')} />
            </StatRow>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <label className="relative block w-full sm:w-80">
                    <span className="sr-only">Find a console or brand</span>
                    <Search size={16} strokeWidth={1.5} className="absolute left-3 top-3 text-fg-muted pointer-events-none" aria-hidden="true" />
                    <input type="search" {...noAutofill} value={f.q} placeholder="Find a console or brand" onChange={e => set({ q: e.target.value })} className={`${adminInputClass} h-10 pl-9`} />
                </label>
                <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:grid max-sm:grid-cols-1">
                    <SelectControl ariaLabel="Brand" className="sm:min-w-[150px]" clearable={false} value={f.brand} onCommit={v => set({ brand: v || 'ALL' })}
                        options={[{ value: 'ALL', label: 'All brands' }, ...brands.map(b => ({ value: b, label: b }))]} />
                    <SelectControl ariaLabel="Release state" className="sm:min-w-[170px]" clearable={false} value={f.release} onCommit={v => set({ release: v || 'ALL' })}
                        options={RELEASES.map(([value, label]) => ({ value, label }))} />
                    <SelectControl ariaLabel="Order" className="sm:min-w-[170px]" clearable={false} value={f.sort} onCommit={v => set({ sort: (v || 'VISITORS') as Sort })}
                        options={SORTS.map(([value, label]) => ({ value, label }))} />
                </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Status">
                    {STATUSES.map(([k, l]) => (
                        <button key={k} type="button" aria-pressed={f.status === k} onClick={() => set({ status: k })} className={chipClass(f.status === k)}>
                            {l} <span className="ml-1 tabular-nums opacity-70">{k === 'ALL' ? inBrand.length : inBrand.filter(c => statusOf(c) === k).length}</span>
                        </button>
                    ))}
                </div>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="What is missing">
                    {GAPS.map(([k, l]) => (
                        <button key={k} type="button" aria-pressed={f.gap === k} onClick={() => set({ gap: k })} className={chipClass(f.gap === k)}>
                            {l} <span className="ml-1 tabular-nums opacity-70">{inStatus.filter(hasGap[k]).length}</span>
                        </button>
                    ))}
                </div>
            </div>

            <div className="mt-3 border border-line bg-surface-card">
                {picked.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 px-5 py-2.5 border-b border-line bg-surface-raised text-ds-label">
                        <span className="font-semibold text-fg mr-2">{picked.length} selected</span>
                        <button type="button" disabled={bulkBusy} onClick={() => runBulk('published')} className={`${mainBtn} h-8`}>{bulkBusy ? 'Working…' : 'Publish'}</button>
                        <button type="button" disabled={bulkBusy} onClick={() => runBulk('draft')} className={`${outlineBtn} h-8`}>Back to draft</button>
                        <button type="button" disabled={bulkBusy} onClick={() => runBulk('archived')} className={`${outlineBtn} h-8`}>Archive</button>
                        <button type="button" onClick={() => setSelected(new Set())} className="ml-auto font-normal text-fg-secondary hover:text-fg">Clear</button>
                    </div>
                )}
                <TableBox minWidth={1060}>
                    <thead>
                        <tr>
                            <Th className="w-10"><input type="checkbox" checked={allPicked} onChange={() => toggle(rows.map(c => c.id), !allPicked)} aria-label="Select every console shown" className="w-4 h-4 accent-violet-500 cursor-pointer align-middle" /></Th>
                            <SortTh k="NAME" sort={f.sort} onSort={sortBy} up>Console</SortTh>
                            <Th>Status</Th>
                            <SortTh k="READINESS" sort={f.sort} onSort={sortBy}>Missing</SortTh>
                            <SortTh k="YEAR" sort={f.sort} onSort={sortBy} right>Year</SortTh>
                            <SortTh k="VISITORS" sort={f.sort} onSort={sortBy} right className="w-32">30 days</SortTh>
                            <SortTh k="CLICKS" sort={f.sort} onSort={sortBy} right>Buy clicks</SortTh>
                            <Th right>Checked</Th>
                            <SortTh k="UPDATED" sort={f.sort} onSort={sortBy} right>Edited</SortTh>
                            <Th right><span className="sr-only">Open</span></Th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map(c => {
                            const n = of(c), live = c.status === 'published';
                            return (
                                <tr key={c.id} className={`${ROW} cursor-pointer`} onClick={() => router.push(`/admin/consoles/${c.slug}`)}>
                                    <td className={TD} onClick={e => e.stopPropagation()}>
                                        <input type="checkbox" checked={selected.has(c.id)} onChange={e => toggle([c.id], e.target.checked)} aria-label={`Select ${c.name}`} className="w-4 h-4 accent-violet-500 cursor-pointer align-middle" />
                                    </td>
                                    <td className={TD}>
                                        <span className="flex items-center gap-3">
                                            <Thumb src={c.image} />
                                            <span>
                                                <Link href={`/admin/consoles/${c.slug}`} onClick={e => e.stopPropagation()} className="block text-ds-body text-fg hover:text-page-2">{c.name}</Link>
                                                <span className="block text-ds-caption text-fg-muted">{c.brand ?? 'No brand'}</span>
                                            </span>
                                        </span>
                                    </td>
                                    <td className={TD}>
                                        <StatusChip status={c.status} />
                                        {c.release !== 'released' && <span className="block mt-1 text-ds-caption text-fg-muted capitalize">{c.release}</span>}
                                    </td>
                                    <td className={TD}><Gaps list={missingFor(c)} /></td>
                                    <td className={`${TDN} text-fg-secondary`}>{c.firstRelease?.slice(0, 4) ?? '·'}</td>
                                    <td className={`${TDN} text-fg`}>{live ? <>{num(n.v30)}<Meter share={(n.v30 / max) * 100} className="h-1 mt-1.5" /></> : '·'}</td>
                                    <td className={`${TDN} text-fg-secondary`}>{n.clicks ? num(n.clicks) : '·'}</td>
                                    <td className={TDN}>{c.checkedAt ? <span className="text-status-success" title={`Checked ${day(c.checkedAt)}`} aria-label="Checked by hand">✓</span> : <span className="text-fg-muted">·</span>}</td>
                                    <td className={`${TDN} text-fg-muted whitespace-nowrap`}>{day(c.updatedAt)}</td>
                                    <td className={`${TD} text-right whitespace-nowrap text-ds-caption`} onClick={e => e.stopPropagation()}>
                                        {c.status === 'draft' && <button type="button" onClick={() => remove(c)} className="mr-3 text-fg-muted hover:text-status-error">Delete</button>}
                                        <a href={live ? `/consoles/${c.slug}` : `/admin/preview/consoles/${c.slug}`} target="_blank" rel="noreferrer" className="text-fg-secondary hover:text-fg">{live ? 'View ↗' : 'Preview ↗'}</a>
                                    </td>
                                </tr>
                            );
                        })}
                        {!rows.length && (
                            <tr>
                                <td colSpan={10} className="px-5 py-10 text-center text-fg-muted">
                                    No consoles match.{' '}
                                    {filtered && <button type="button" onClick={() => set({ status: 'ALL', gap: 'ALL', brand: 'ALL', release: 'ALL', q: '' })} className="underline underline-offset-2 text-fg-secondary hover:text-fg">Clear the filters</button>}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </TableBox>
                <MoreRows shown={limit} total={list.length} onMore={() => setLimit(l => l + 25)} />
            </div>
            <TrafficNote traffic={numbers.freshness} className="mt-6" />

            {creating && <NewConsoleDialog manufacturers={manufacturers} onClose={() => setCreating(false)} />}
        </AdminPage>
    );
}
