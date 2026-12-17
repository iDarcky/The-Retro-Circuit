
'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { bulkSetConsoleStatus } from '../../app/actions/dashboard';
import Link from './shell/AdminLink';
import { useRouter } from 'next/navigation';
import { timeAgo } from '@/lib/utils/date-formatter';
import NewConsoleDialog from './NewConsoleDialog';
import { AdminPage, AdminTitle, Crumbs, StatusChip, adminInputClass, mainBtn, outlineBtn } from './shell/ui';
import { SelectControl, noAutofill } from './kit/fields';
import { ShowMore } from './kit/layout';
import { Manufacturer } from '@/lib/types';
import { deleteConsole } from '@/app/actions';

interface AdminConsoleRow {
    name: string;
    slug: string;
    id: string;
    status?: string;
    updated_at?: string;
    checked_at?: string | null;
    image_url?: string | null;
    device_category?: string | null;
    release_status?: string | null;
    manufacturer?: { name: string } | null;
    variants?: { id: string; price_launch_usd?: number | null; image_url?: string | null; cpu_model?: string | null; soc_name?: string | null; release_date?: string | null }[] | null;
}

interface ConsoleIndexClientProps {
    initialConsoles: AdminConsoleRow[];
    initialManufacturers: Manufacturer[];
}

type SortKey = 'NAME' | 'UPDATED' | 'BRAND' | 'READINESS' | 'YEAR';
type GapKey = 'ALL' | 'NO_IMAGE' | 'NO_VARIANT' | 'NO_PRICE' | 'READY' | 'CHECKED' | 'UNCHECKED';

/**
 * What still blocks this console from being published.
 * An image is required to publish (the console editor checks this); a console with no
 * variant has no specs at all; price drives the Best-Of guides and the finder.
 */
/* "Ready" means ready *to publish*, so an already-published console is not ready — it
 * is done. Without this the chip counted every console with no gaps, and since a
 * published console has an image, a variant and a price by definition, all 77 of them
 * landed in a queue labelled "ready to publish" beside the 2 drafts that actually were.
 * The hub's dashboard has always drawn this line; the index did not. */
const isReadyToPublish = (c: AdminConsoleRow): boolean =>
    (c.status || 'draft').toLowerCase() !== 'published' && getGaps(c).length === 0;

function getGaps(c: AdminConsoleRow): string[] {
    const gaps: string[] = [];
    const variants = c.variants || [];
    const hasImage = Boolean(c.image_url) || variants.some((v) => v.image_url);
    if (!hasImage) gaps.push('IMAGE');
    if (variants.length === 0) gaps.push('VARIANT');
    else if (!variants.some((v) => (v.price_launch_usd ?? 0) > 0)) gaps.push('PRICE');
    return gaps;
}

/* Five publish conditions, in the order they usually get filled in. The index shows
 * them as a meter so you can tell "one field away" from "nothing entered" without
 * opening the record. */
function completeness(c: AdminConsoleRow): { done: number; total: number } {
    const variants = c.variants || [];
    const v = variants[0] as any;
    const checks = [
        Boolean(c.name && c.slug),
        variants.length > 0,
        Boolean(v?.cpu_model || v?.soc_name),
        (v?.price_launch_usd ?? 0) > 0,
        Boolean(c.image_url) || variants.some((x) => x.image_url),
    ];
    return { done: checks.filter(Boolean).length, total: checks.length };
}

/** Earliest dated variant. The console itself carries no date. */
function releaseYear(c: AdminConsoleRow): string | null {
    const dates = (c.variants || []).map(v => v.release_date).filter(Boolean) as string[];
    if (dates.length === 0) return null;
    return dates.sort()[0].slice(0, 4);
}


export default function ConsoleIndexClient({ initialConsoles, initialManufacturers }: ConsoleIndexClientProps) {
    const router = useRouter();
    // The admin hub links straight to a gap: /admin/consoles?status=DRAFT&gap=NO_IMAGE.
    const params = useSearchParams();
    const statusParam = (params.get('status') || '').toUpperCase();
    const gapParam = (params.get('gap') || '').toUpperCase();
    const initialStatus = (['ALL', 'DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'] as const)
        .find(v => v === statusParam) ?? 'ALL';
    const initialGap = (['ALL', 'NO_IMAGE', 'NO_VARIANT', 'NO_PRICE', 'READY', 'CHECKED', 'UNCHECKED'] as const)
        .find(v => v === gapParam) ?? 'ALL';

    const [consoles, setConsoles] = useState(initialConsoles);
    const [filter, setFilter] = useState<'ALL' | 'DRAFT' | 'REVIEW' | 'PUBLISHED' | 'ARCHIVED'>(initialStatus);
    const [search, setSearch] = useState(params.get('q') || '');
    const [brand, setBrand] = useState(params.get('brand') || 'ALL');
    const [gap, setGap] = useState<GapKey>(initialGap);
    const [sort, setSort] = useState<SortKey>(
        (['NAME', 'UPDATED', 'BRAND', 'READINESS', 'YEAR'] as const).find(v => v === (params.get('sort') || '').toUpperCase()) ?? 'NAME'
    );
    const [release, setRelease] = useState<string>((params.get('release') || 'ALL').toLowerCase() === 'all' ? 'ALL' : (params.get('release') || 'ALL').toLowerCase());

    // SwissModal State
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [bulkBusy, setBulkBusy] = useState(false);
    const [limit, setLimit] = useState(10);
    // Back to the first 10 whenever a filter changes (set while rendering, not in an effect).
    const filterKey = [filter, search, brand, gap, sort, release].join('|');
    const [seenFilterKey, setSeenFilterKey] = useState(filterKey);
    if (filterKey !== seenFilterKey) { setSeenFilterKey(filterKey); setLimit(10); }
    // ?new=1 (from the hub's "New console") opens the dialog straight away.
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(params.get('new') === '1');

    // Sync state with props if they change (e.g. after router.refresh)
    const [seenInitial, setSeenInitial] = useState(initialConsoles);
    if (initialConsoles !== seenInitial) { setSeenInitial(initialConsoles); setConsoles(initialConsoles); }

    /* Mirror the filters into the URL.
     *
     * They used to live only in component state, so opening a console and pressing Back
     * dropped you at the unfiltered top of 462 rows and you had to re-find your place.
     * replace() rather than push() keeps one history entry per filter change instead of
     * one per keystroke, and the reader above seeds state from the same params. */
    useEffect(() => {
        const q = new URLSearchParams();
        if (filter !== 'ALL') q.set('status', filter);
        if (gap !== 'ALL') q.set('gap', gap);
        if (brand !== 'ALL') q.set('brand', brand);
        if (release !== 'ALL') q.set('release', release);
        if (sort !== 'NAME') q.set('sort', sort);
        if (search.trim()) q.set('q', search.trim());
        const qs = q.toString();
        router.replace(qs ? `/admin/consoles?${qs}` : '/admin/consoles', { scroll: false });
    }, [filter, gap, brand, release, sort, search, router]);

    // Every count on the chips follows the chosen brand, so picking Anbernic shows
    // how many Anbernic drafts lack a photo, not the whole catalogue's number.
    const inBrand = brand === 'ALL' ? consoles : consoles.filter(c => c.manufacturer?.name === brand);
    const counts = {
        ALL: inBrand.length,
        DRAFT: inBrand.filter(c => c.status === 'draft' || !c.status).length,
        REVIEW: inBrand.filter(c => c.status === 'review').length,
        PUBLISHED: inBrand.filter(c => c.status === 'published').length,
        ARCHIVED: inBrand.filter(c => c.status === 'archived').length,
    };

    // Brands present in the data, so the dropdown never lists an empty option.
    const brands = Array.from(
        new Set(consoles.map(c => c.manufacturer?.name).filter(Boolean) as string[])
    ).sort((a, b) => a.localeCompare(b));

    // Gap counts respect the active status tab — "12 drafts missing an image" is the
    // useful number, not 12 across the whole catalogue.
    const inStatus = inBrand.filter(c => {
        const currentStatus = c.status ? c.status.toUpperCase() : 'DRAFT';
        return filter === 'ALL' || currentStatus === filter;
    });
    const gapCounts = {
        ALL: inStatus.length,
        NO_IMAGE: inStatus.filter(c => getGaps(c).includes('IMAGE')).length,
        NO_VARIANT: inStatus.filter(c => getGaps(c).includes('VARIANT')).length,
        NO_PRICE: inStatus.filter(c => getGaps(c).includes('PRICE')).length,
        READY: inStatus.filter(isReadyToPublish).length,
        CHECKED: inStatus.filter(c => c.checked_at).length,
        UNCHECKED: inStatus.filter(c => !c.checked_at).length,
    };

    const filteredConsoles = consoles.filter(c => {
        const q = search.toLowerCase();
        const nameMatch = c.name ? c.name.toLowerCase().includes(q) : false;
        const slugMatch = c.slug ? c.slug.toLowerCase().includes(q) : false;
        const brandMatch = c.manufacturer?.name ? c.manufacturer.name.toLowerCase().includes(q) : false;
        const matchesSearch = !search || nameMatch || slugMatch || brandMatch;

        const currentStatus = c.status ? c.status.toUpperCase() : 'DRAFT';
        const matchesFilter = filter === 'ALL' || currentStatus === filter;

        const matchesBrand = brand === 'ALL' || c.manufacturer?.name === brand;

        const gaps = getGaps(c);
        const matchesGap =
            gap === 'ALL' ? true :
            gap === 'READY' ? isReadyToPublish(c) :
            gap === 'CHECKED' ? Boolean(c.checked_at) :
            gap === 'UNCHECKED' ? !c.checked_at :
            gap === 'NO_IMAGE' ? gaps.includes('IMAGE') :
            gap === 'NO_VARIANT' ? gaps.includes('VARIANT') :
            gaps.includes('PRICE');

        const matchesRelease = release === 'ALL' || (c.release_status || 'released') === release;

        return matchesSearch && matchesFilter && matchesBrand && matchesGap && matchesRelease;
    }).sort((a, b) => {
        switch (sort) {
            case 'UPDATED':
                return new Date(b.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime();
            case 'BRAND':
                return (a.manufacturer?.name || '').localeCompare(b.manufacturer?.name || '')
                    || a.name.localeCompare(b.name);
            case 'READINESS':
                // Most incomplete first — that is the work queue.
                return getGaps(b).length - getGaps(a).length || a.name.localeCompare(b.name);
            case 'YEAR': {
                // Newest first; undated sinks rather than sorting as year zero.
                const ya = releaseYear(a), yb = releaseYear(b);
                if (!ya && !yb) return a.name.localeCompare(b.name);
                if (!ya) return 1;
                if (!yb) return -1;
                return yb.localeCompare(ya) || a.name.localeCompare(b.name);
            }
            default:
                return a.name.localeCompare(b.name);
        }
    });


    // Selection follows the visible rows: "select all" means all of this filter, not
    // all 462, and changing the filter drops anything no longer on screen.
    const visibleIds = filteredConsoles.slice(0, limit).map(c => c.id);
    const selectedVisible = visibleIds.filter(id => selected.has(id));
    const allVisibleSelected = visibleIds.length > 0 && selectedVisible.length === visibleIds.length;

    const toggleRow = (id: string) => setSelected(prev => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id); else next.add(id);
        return next;
    });
    const toggleAllVisible = () => setSelected(prev => {
        const next = new Set(prev);
        if (allVisibleSelected) visibleIds.forEach(id => next.delete(id));
        else visibleIds.forEach(id => next.add(id));
        return next;
    });

    const runBulk = async (status: 'draft' | 'review' | 'published' | 'archived') => {
        const ids = selectedVisible;
        if (ids.length === 0) return;
        if (status === 'published' || status === 'archived') {
            const verb = status === 'published' ? 'Publish' : 'Archive';
            if (!confirm(`${verb} ${ids.length} console${ids.length > 1 ? 's' : ''}?`)) return;
        }
        setBulkBusy(true);
        const res = await bulkSetConsoleStatus(ids, status);
        setBulkBusy(false);
        if (!res.success && res.message) alert(res.message);
        else if (res.failed.length > 0) alert(`${res.updated} updated, ${res.failed.length} failed.`);
        setSelected(new Set());
        router.refresh();
    };

    const handleDelete = async (id: string, name: string) => {
        if (confirm(`Delete the draft "${name}" and its variants? This cannot be undone.`)) {
            const result = await deleteConsole(id);
            if (result.success) {
                router.refresh();
            } else {
                alert(`Could not delete: ${result.message}`);
            }
        }
    };

    const chip = (on: boolean) =>
        `h-8 px-3 border text-ds-label font-normal whitespace-nowrap ${on ? 'bg-fg text-surface-page border-fg' : 'border-line-strong text-fg-secondary hover:border-fg-muted hover:text-fg'}`;
    const STATUS_LABEL: Record<string, string> = { ALL: 'All', DRAFT: 'Drafts', REVIEW: 'Review', PUBLISHED: 'Published', ARCHIVED: 'Archived' };

    return (
        <AdminPage>
            <Crumbs items={[{ label: 'Hub', href: '/admin' }, { label: 'Consoles' }]} />
            <AdminTitle
                sub={`${counts.PUBLISHED} published, ${counts.DRAFT} drafts, ${counts.ALL} in all`}
                actions={<button type="button" className={mainBtn} onClick={() => setIsCreateModalOpen(true)}>+ New console</button>}
            >
                Consoles
            </AdminTitle>

            {/* Status and search */}
            <div className="flex flex-col md:flex-row gap-3 mb-3 justify-between">
                <div className="flex flex-wrap gap-1.5">
                    {(['ALL', 'DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'] as const).map((f) => (
                        <button key={f} type="button" onClick={() => setFilter(f)} className={chip(filter === f)} aria-pressed={filter === f}>
                            {STATUS_LABEL[f]} <span className="tabular-nums opacity-70">{counts[f]}</span>
                        </button>
                    ))}
                </div>
                <input
                    type="search"
                    {...noAutofill}
                    placeholder="Search name, address or brand"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className={`${adminInputClass} md:w-72`}
                    aria-label="Search consoles"
                />
            </div>

            {/* What needs doing, then brand, release and sort */}
            <div className="flex flex-col lg:flex-row gap-3 mb-3 justify-between lg:items-center">
                <div className="flex flex-wrap gap-1.5">
                    {([
                        ['ALL', 'Any'],
                        ['READY', 'Ready to publish'],
                        ['NO_IMAGE', 'No photo'],
                        ['NO_VARIANT', 'No variant'],
                        ['NO_PRICE', 'No price'],
                        ['UNCHECKED', 'Not checked'],
                        ['CHECKED', 'Checked'],
                    ] as [GapKey, string][]).map(([key, label]) => (
                        <button key={key} type="button" onClick={() => setGap(key)} className={chip(gap === key)} aria-pressed={gap === key}>
                            {label} <span className="tabular-nums opacity-70">{gapCounts[key]}</span>
                        </button>
                    ))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                    <SelectControl ariaLabel="Filter by brand" className="min-w-[160px]" clearable={false} value={brand} onCommit={(v) => setBrand(v || 'ALL')}
                        options={[{ value: 'ALL', label: 'All brands' }, ...brands.map((b) => ({ value: b, label: b }))]} />
                    <SelectControl ariaLabel="Filter by release status" className="min-w-[170px]" clearable={false} value={release} onCommit={(v) => setRelease(v || 'ALL')}
                        options={[{ value: 'ALL', label: 'Any release state' }, { value: 'released', label: 'Released' }, { value: 'upcoming', label: 'Upcoming' }, { value: 'rumoured', label: 'Rumoured' }, { value: 'discontinued', label: 'Discontinued' }]} />
                    <SelectControl ariaLabel="Sort order" className="min-w-[160px]" clearable={false} value={sort} onCommit={(v) => setSort((v || 'NAME') as SortKey)}
                        options={[{ value: 'NAME', label: 'Name A to Z' }, { value: 'UPDATED', label: 'Recently edited' }, { value: 'BRAND', label: 'Brand' }, { value: 'READINESS', label: 'Least complete' }, { value: 'YEAR', label: 'Newest first' }]} />
                </div>
            </div>

            <p className="text-ds-caption text-fg-muted mb-3">
                Showing {filteredConsoles.length} of {consoles.length}
                {(brand !== 'ALL' || gap !== 'ALL' || release !== 'ALL' || search) && (
                    <button type="button" onClick={() => { setBrand('ALL'); setGap('ALL'); setRelease('ALL'); setSearch(''); }}
                        className="ml-3 underline underline-offset-2 hover:text-fg">
                        Clear filters
                    </button>
                )}
            </p>

            {selectedVisible.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 px-3 py-2 mb-2 border border-fg bg-surface-raised text-ds-label">
                    <span className="font-semibold text-fg mr-2">{selectedVisible.length} selected</span>
                    <button type="button" disabled={bulkBusy} onClick={() => runBulk('published')} className={`${mainBtn} h-8`}>{bulkBusy ? 'Working…' : 'Publish'}</button>
                    <button type="button" disabled={bulkBusy} onClick={() => runBulk('draft')} className={`${outlineBtn} h-8`}>Back to draft</button>
                    <button type="button" disabled={bulkBusy} onClick={() => runBulk('archived')} className={`${outlineBtn} h-8`}>Archive</button>
                    <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-fg-secondary hover:text-fg">Clear</button>
                </div>
            )}

            <div className="border border-line bg-surface-card overflow-x-auto">
                <table className="w-full text-left text-ds-label font-normal">
                    <thead>
                        <tr className="border-b border-line text-fg-muted text-ds-caption">
                            <th className="px-3 py-2.5 w-10">
                                <input type="checkbox" checked={allVisibleSelected} onChange={toggleAllVisible}
                                    aria-label="Select all visible consoles" className="w-4 h-4 accent-violet-500 cursor-pointer align-middle" />
                            </th>
                            <th className="px-3 py-2.5 font-normal">Console</th>
                            <th className="px-3 py-2.5 font-normal hidden md:table-cell">Brand</th>
                            <th className="px-3 py-2.5 font-normal">Status</th>
                            <th className="px-3 py-2.5 font-normal hidden lg:table-cell">Release</th>
                            <th className="px-3 py-2.5 font-normal hidden lg:table-cell w-16">Year</th>
                            <th className="px-3 py-2.5 font-normal">Missing</th>
                            <th className="px-3 py-2.5 font-normal hidden md:table-cell">Edited</th>
                            <th className="px-3 py-2.5 font-normal text-right"><span className="sr-only">Actions</span></th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredConsoles.slice(0, limit).map((c) => {
                            const gaps = getGaps(c);
                            const { done, total } = completeness(c);
                            return (
                                <tr key={c.id} onClick={() => router.push(`/admin/consoles/${c.slug}`)}
                                    className="border-b border-line last:border-b-0 hover:bg-surface-raised cursor-pointer group">
                                    <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                                        <input type="checkbox" checked={selected.has(c.id)} onChange={() => toggleRow(c.id)}
                                            aria-label={`Select ${c.name}`} className="w-4 h-4 accent-violet-500 cursor-pointer align-middle" />
                                    </td>
                                    <td className="px-3 py-2.5">
                                        <Link href={`/admin/consoles/${c.slug}`} onClick={(e) => e.stopPropagation()} className="text-ds-body font-semibold text-fg group-hover:text-page">
                                            {c.name}
                                        </Link>
                                        {c.checked_at && (
                                            <span className="ml-2 text-status-success" title={`Checked ${new Date(c.checked_at).toLocaleDateString()}`} aria-label="Checked">✓</span>
                                        )}
                                        <span className="block font-mono text-ds-caption text-fg-muted">{c.slug}</span>
                                    </td>
                                    <td className="px-3 py-2.5 text-fg-secondary hidden md:table-cell">{c.manufacturer?.name || '-'}</td>
                                    <td className="px-3 py-2.5"><StatusChip status={c.status} /></td>
                                    <td className="px-3 py-2.5 text-fg-secondary hidden lg:table-cell capitalize">{c.release_status || 'released'}</td>
                                    <td className="px-3 py-2.5 text-fg-secondary tabular-nums hidden lg:table-cell">{releaseYear(c) || <span className="text-fg-muted">-</span>}</td>
                                    <td className="px-3 py-2.5">
                                        {gaps.length === 0 ? (
                                            <span className="text-ds-caption text-fg-muted" title={`${done} of ${total} basics in place`}>Nothing</span>
                                        ) : (
                                            <span className="flex flex-wrap gap-1">
                                                {gaps.map((g) => (
                                                    <span key={g} className="text-ds-caption px-1.5 border border-amber-400/40 text-status-warning">
                                                        {g === 'IMAGE' ? 'Photo' : g === 'VARIANT' ? 'Variant' : 'Price'}
                                                    </span>
                                                ))}
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-3 py-2.5 text-ds-caption text-fg-muted hidden md:table-cell whitespace-nowrap">{timeAgo(c.updated_at)}</td>
                                    <td className="px-3 py-2.5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                        <a href={c.status === 'published' ? `/consoles/${c.slug}` : `/admin/preview/consoles/${c.slug}`} target="_blank" rel="noreferrer"
                                            className="text-ds-caption text-fg-secondary hover:text-fg">
                                            {c.status === 'published' ? 'View ↗' : 'Preview ↗'}
                                        </a>
                                        {c.status === 'draft' && (
                                            <button type="button" onClick={() => handleDelete(c.id, c.name)}
                                                className="ml-3 text-ds-caption text-fg-muted hover:text-status-error">Delete</button>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                        {filteredConsoles.length === 0 && (
                            <tr><td colSpan={9} className="p-8 text-center text-fg-muted">No consoles match these filters.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
            <ShowMore shown={Math.min(limit, filteredConsoles.length)} total={filteredConsoles.length}
                onMore={() => setLimit(l => l + 10)} onAll={() => setLimit(Infinity)} />

            {isCreateModalOpen && <NewConsoleDialog manufacturers={initialManufacturers} onClose={() => setIsCreateModalOpen(false)} />}
        </AdminPage>
    );
}
