'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { addManufacturer } from '@/app/actions';
import Link from './shell/AdminLink';
import {
    AdminPage, AdminTitle, Crumbs, adminInputClass, adminLabelClass, adminNoteClass, adminErrorClass, mainBtn, outlineBtn,
} from './shell/ui';
import { noAutofill } from './kit/fields';
import { StatRow, StatTile, chipClass } from './kit/stats';
import { Meter } from './kit/charts';
import { Gaps, MoreRows, ROW, SortTh, TD, TDN, TableBox, Th } from './kit/table';
import TrafficNote from './kit/traffic';
import { num, type Freshness } from '../../lib/admin/stats';

export interface BrandRow {
    id: string; name: string; slug: string; logo: string | null; country: string | null; checked: boolean; missing: string[];
    /** Consoles in the catalogue, the live ones, and those pages' visitors (30 days) and buy clicks. */
    total: number; live: number; visitors: number; clicks: number;
}

const FILTERS = [['live', 'With a public page'], ['gaps', 'Public page with gaps'], ['drafts', 'All drafts'], ['unchecked', 'Not checked'], ['checked', 'Checked'], ['all', 'All']] as const;
type Filter = typeof FILTERS[number][0];
const matches: Record<Filter, (b: BrandRow) => boolean> = {
    live: b => b.live > 0,
    gaps: b => b.live > 0 && b.missing.length > 0,
    drafts: b => b.live === 0,
    unchecked: b => !b.checked,
    checked: b => b.checked,
    all: () => true,
};
type Key = 'name' | 'live' | 'visitors' | 'clicks';

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

/** Every maker, with its live consoles and how many people visit them. */
export default function FabricatorClient({ brands, freshness }: { brands: BrandRow[]; freshness: Freshness | null }) {
    const router = useRouter();
    const params = useSearchParams();
    const [filter, setFilter] = useState<Filter>(() => FILTERS.find(([k]) => k === params.get('show'))?.[0] ?? 'live');
    const [q, setQ] = useState('');
    const [sort, setSort] = useState<Key>('visitors');
    const [limit, setLimit] = useState(25);
    const [creating, setCreating] = useState(params.get('new') === '1');

    // Old deep links (?edit_id=) go to the brand's own editor now.
    useEffect(() => {
        const target = brands.find(b => b.id === params.get('edit_id'));
        if (target) router.replace(`/admin/fabricators/${target.slug}`);
    }, [params, brands, router]);

    const pick = (f: Filter) => {
        setFilter(f);
        setLimit(25);
        const url = new URL(window.location.href);
        if (f === 'live') url.searchParams.delete('show'); else url.searchParams.set('show', f);
        url.searchParams.delete('new');
        window.history.replaceState(null, '', url);
    };
    const count = (f: Filter) => brands.filter(matches[f]).length;
    const s = q.trim().toLowerCase();
    // A search looks through every brand, whichever chip is on.
    const list = brands.filter(b => (s ? b.name.toLowerCase().includes(s) || (b.country ?? '').toLowerCase().includes(s) : matches[filter](b)))
        .sort((a, b) => (sort === 'name' ? 0 : b[sort] - a[sort]) || (sort === 'name' ? 0 : b.live - a.live || b.total - a.total) || a.name.localeCompare(b.name));
    const max = Math.max(1, ...brands.map(b => b.visitors));
    const tile = (f: Filter) => ({ on: !s && filter === f, onClick: () => { setQ(''); pick(f); } });
    const sortBy = (k: Key) => { setSort(k); setLimit(25); };

    return (
        <AdminPage>
            <Crumbs items={[{ label: 'Hub', href: '/admin' }, { label: 'Brands' }]} />
            <AdminTitle sub="Every maker, with how many people visit its consoles." actions={<button type="button" className={mainBtn} onClick={() => setCreating(true)}>New brand</button>}>Brands</AdminTitle>

            <StatRow>
                <StatTile label="Brands" value={num(brands.length)} sub="In the database" {...tile('all')} />
                <StatTile label="With a public page" value={num(count('live'))} sub="At least one live console" {...tile('live')} />
                <StatTile label="Public page with gaps" value={num(count('gaps'))} tone={count('gaps') ? 'warning' : 'success'} sub="No logo, description or country" {...tile('gaps')} />
                <StatTile label="Checked by hand" value={num(count('checked'))} sub={`Of ${num(brands.length)}`} {...tile('checked')} />
            </StatRow>

            <div className="mt-4 flex flex-wrap items-center gap-2">
                <label className="relative block w-full sm:w-72">
                    <span className="sr-only">Find a brand</span>
                    <Search size={16} strokeWidth={1.5} className="absolute left-3 top-2.5 text-fg-muted pointer-events-none" aria-hidden="true" />
                    <input type="search" {...noAutofill} value={q} placeholder="Find a brand or country" onChange={e => { setQ(e.target.value); setLimit(25); }} className={`${adminInputClass} h-9 pl-9`} />
                </label>
                {FILTERS.map(([k, l]) => (
                    <button key={k} type="button" aria-pressed={!s && filter === k} onClick={() => { setQ(''); pick(k); }} className={chipClass(!s && filter === k)}>
                        {l} <span className="ml-1 tabular-nums opacity-70">{count(k)}</span>
                    </button>
                ))}
            </div>

            <div className="mt-3 border border-line bg-surface-card">
                <TableBox minWidth={820}>
                    <thead>
                        <tr>
                            <SortTh k="name" sort={sort} onSort={sortBy} up>Brand</SortTh>
                            <Th>Country</Th>
                            <SortTh k="live" sort={sort} onSort={sortBy} className="w-48">Live consoles</SortTh>
                            <SortTh k="visitors" sort={sort} onSort={sortBy} right className="w-40">Visitors, 30 days</SortTh>
                            <SortTh k="clicks" sort={sort} onSort={sortBy} right>Buy clicks</SortTh>
                            <Th>Missing</Th>
                        </tr>
                    </thead>
                    <tbody>
                        {list.slice(0, limit).map(b => (
                            <tr key={b.id} className={`${ROW} cursor-pointer`} onClick={() => router.push(`/admin/fabricators/${b.slug}`)}>
                                <td className={TD}>
                                    <span className="flex items-center gap-3">
                                        <BrandMark name={b.name} logo={b.logo} />
                                        <Link href={`/admin/fabricators/${b.slug}`} onClick={e => e.stopPropagation()} className="text-ds-body text-fg hover:text-page-2">{b.name}</Link>
                                        {b.checked && <span className="text-status-success" aria-label="Checked by hand">✓</span>}
                                    </span>
                                </td>
                                <td className={`${TD} text-fg-secondary`}>{b.country ?? <span className="text-fg-muted">·</span>}</td>
                                <td className={TD}>
                                    <span className="font-mono text-ds-caption tabular-nums text-fg">{b.live} <span className="text-fg-muted">of {b.total}</span></span>
                                    <Meter share={b.total ? (b.live / b.total) * 100 : 0} colour="var(--status-success)" className="h-1 mt-1.5" />
                                </td>
                                <td className={`${TDN} text-fg`}>{b.live ? <>{num(b.visitors)}<Meter share={(b.visitors / max) * 100} className="h-1 mt-1.5" /></> : '·'}</td>
                                <td className={`${TDN} text-fg-secondary`}>{b.clicks ? num(b.clicks) : '·'}</td>
                                <td className={TD}><Gaps list={b.missing} /></td>
                            </tr>
                        ))}
                        {!list.length && <tr><td colSpan={6} className="px-5 py-10 text-center text-fg-muted">No brands match.</td></tr>}
                    </tbody>
                </TableBox>
                <MoreRows shown={limit} total={list.length} onMore={() => setLimit(l => l + 25)} />
            </div>
            <TrafficNote traffic={freshness} className="mt-6" />

            {creating && <NewBrandDialog onClose={() => setCreating(false)} />}
        </AdminPage>
    );
}

/** The logo in a square, or the name's first two letters when there is none or its file is broken. */
export function BrandMark({ name, logo, size = 36 }: { name: string; logo: string | null; size?: number }) {
    const [broken, setBroken] = useState<string | null>(null);
    return (
        <span className="shrink-0 grid place-items-center bg-surface-raised font-mono text-ds-caption text-fg-muted overflow-hidden" style={{ width: size, height: size }} aria-hidden="true">
            {logo && logo !== broken
                // eslint-disable-next-line @next/next/no-img-element -- small admin logo, no need to spend image-optimisation quota
                ? <img src={logo} alt="" loading="lazy" onError={() => setBroken(logo)}
                    // A file that failed before React took over never fires onError.
                    ref={el => { if (el?.complete && el.currentSrc && !el.naturalWidth && !/\.svg/i.test(logo)) setBroken(logo); }}
                    className="w-full h-full object-contain p-1" />
                : name.slice(0, 2).toUpperCase()}
        </span>
    );
}

function NewBrandDialog({ onClose }: { onClose: () => void }) {
    const router = useRouter();
    const [name, setName] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const ref = useRef<HTMLInputElement>(null);

    useEffect(() => {
        ref.current?.focus();
        const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', h);
        return () => window.removeEventListener('keydown', h);
    }, [onClose]);

    const create = async (e: React.FormEvent) => {
        e.preventDefault();
        const slug = slugify(name);
        if (!slug) { setError('Give it a name.'); return; }
        setBusy(true);
        const res = await addManufacturer({ name: name.trim(), slug } as any);
        if (!res.success) {
            setBusy(false);
            setError(/duplicate|unique/i.test(res.message || '') ? `A brand at /fabricators/${slug} already exists.` : (res.message || 'Could not create it.'));
            return;
        }
        router.push(`/admin/fabricators/${slug}`);
    };

    return (
        <div className="fixed inset-0 z-[70] flex items-start justify-center bg-surface-page/90 p-4 pt-[12vh]" onClick={onClose}>
            <form role="dialog" aria-modal="true" aria-labelledby="new-brand-title" onSubmit={create} onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[440px] bg-surface-card border border-line-strong p-5 space-y-4">
                <h2 id="new-brand-title" className="font-pixel text-[14px] text-fg">New brand</h2>
                <div>
                    <label className={adminLabelClass} htmlFor="nb-name">Name</label>
                    <input id="nb-name" ref={ref} type="search" {...noAutofill} className={adminInputClass} value={name}
                        onChange={(e) => setName(e.target.value)} placeholder="e.g. Anbernic" />
                    {name && <p className={`${adminNoteClass} font-mono`}>/fabricators/{slugify(name)}</p>}
                </div>
                {error && <p className={adminErrorClass}>{error}</p>}
                <div className="flex gap-2">
                    <button type="submit" className={mainBtn} disabled={busy}>{busy ? 'Creating…' : 'Create and open'}</button>
                    <button type="button" className={outlineBtn} onClick={onClose}>Cancel</button>
                </div>
            </form>
        </div>
    );
}
