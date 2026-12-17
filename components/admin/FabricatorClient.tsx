'use client';

import { useEffect, useRef, useState } from 'react';
import Link from './shell/AdminLink';
import { useRouter, useSearchParams } from 'next/navigation';
import { Manufacturer } from '@/lib/types';
import { addManufacturer } from '@/app/actions';
import {
    AdminPage, AdminTitle, Crumbs, adminInputClass, adminLabelClass, adminNoteClass, adminErrorClass, mainBtn, outlineBtn,
} from './shell/ui';
import { noAutofill } from './kit/fields';
import { ShowMore } from './kit/layout';

interface FabricatorClientProps {
    initialManufacturers: Manufacturer[];
    /** consoles per brand, keyed by manufacturer id. */
    counts?: Record<string, { total: number; published: number }>;
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

/** Brands list. Each row opens the brand editor; "New brand" asks only for a name. */
export default function FabricatorClient({ initialManufacturers, counts = {} }: FabricatorClientProps) {
    const router = useRouter();
    const params = useSearchParams();
    const [search, setSearch] = useState('');
    const [checkFilter, setCheckFilter] = useState<'ALL' | 'CHECKED' | 'UNCHECKED'>('ALL');
    const [limit, setLimit] = useState(10);
    // Back to the first 10 whenever the search or filter changes (set while rendering).
    const filterKey = `${search}|${checkFilter}`;
    const [seenFilterKey, setSeenFilterKey] = useState(filterKey);
    if (filterKey !== seenFilterKey) { setSeenFilterKey(filterKey); setLimit(10); }
    const [creating, setCreating] = useState(params.get('new') === '1');

    // Old deep links (?edit_id=) go to the brand's own editor now.
    useEffect(() => {
        const editId = params.get('edit_id');
        const target = editId && initialManufacturers.find(m => m.id === editId);
        if (target) router.replace(`/admin/fabricators/${target.slug}`);
    }, [params, initialManufacturers, router]);

    const isChecked = (m: Manufacturer) => Boolean((m as any).checked_at);
    const q = search.toLowerCase();
    const rows = initialManufacturers.filter(m =>
        (m.name.toLowerCase().includes(q) || (m.country || '').toLowerCase().includes(q)) &&
        (checkFilter === 'ALL' || (checkFilter === 'CHECKED') === isChecked(m)));

    const chip = (on: boolean) =>
        `h-8 px-3 border text-ds-label font-normal ${on ? 'bg-fg text-surface-page border-fg' : 'border-line-strong text-fg-secondary hover:border-fg-muted hover:text-fg'}`;
    const live = initialManufacturers.filter(m => (counts[m.id]?.published ?? 0) > 0).length;

    return (
        <AdminPage>
            <Crumbs items={[{ label: 'Hub', href: '/admin' }, { label: 'Brands' }]} />
            <AdminTitle
                sub={`${initialManufacturers.length} brands, ${live} with a public page`}
                actions={<button type="button" className={mainBtn} onClick={() => setCreating(true)}>+ New brand</button>}
            >
                Brands
            </AdminTitle>

            <div className="flex flex-col md:flex-row md:justify-between gap-3 mb-3">
                <div className="flex flex-wrap gap-1.5">
                    {([['ALL', 'All'], ['UNCHECKED', 'Not checked'], ['CHECKED', 'Checked']] as const).map(([key, label]) => (
                        <button key={key} type="button" onClick={() => setCheckFilter(key)} className={chip(checkFilter === key)} aria-pressed={checkFilter === key}>
                            {label}{' '}
                            <span className="tabular-nums opacity-70">
                                {key === 'ALL' ? initialManufacturers.length : initialManufacturers.filter(m => (key === 'CHECKED') === isChecked(m)).length}
                            </span>
                        </button>
                    ))}
                </div>
                <input type="search" {...noAutofill} aria-label="Search brands" placeholder="Search name or country" value={search}
                    onChange={(e) => setSearch(e.target.value)} className={`${adminInputClass} md:w-64`} />
            </div>

            <div className="border border-line bg-surface-card overflow-x-auto">
                <table className="w-full text-left text-ds-label font-normal">
                    <thead>
                        <tr className="border-b border-line text-fg-muted text-ds-caption">
                            <th className="px-3 py-2.5 font-normal">Brand</th>
                            <th className="px-3 py-2.5 font-normal hidden md:table-cell">Country</th>
                            <th className="px-3 py-2.5 font-normal">Consoles</th>
                            <th className="px-3 py-2.5 font-normal hidden md:table-cell">Public page</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.slice(0, limit).map(m => {
                            const c = counts[m.id] || { total: 0, published: 0 };
                            return (
                                <tr key={m.id} onClick={() => router.push(`/admin/fabricators/${m.slug}`)}
                                    className="border-b border-line last:border-b-0 hover:bg-surface-raised cursor-pointer group">
                                    <td className="px-3 py-2.5">
                                        <span className="flex items-center gap-3">
                                            {m.image_url
                                                // eslint-disable-next-line @next/next/no-img-element -- 24px admin logo, no need to spend image-optimisation quota
                                                ? <img src={m.image_url} alt="" className="w-6 h-6 object-contain shrink-0" />
                                                : <span className="w-6 h-6 shrink-0 border border-line" aria-hidden="true" />}
                                            <Link href={`/admin/fabricators/${m.slug}`} onClick={(e) => e.stopPropagation()}
                                                className="text-ds-body font-semibold text-fg group-hover:text-page">{m.name}</Link>
                                            {isChecked(m) && <span className="text-status-success" aria-label="Checked">✓</span>}
                                        </span>
                                    </td>
                                    <td className="px-3 py-2.5 text-fg-secondary hidden md:table-cell">{m.country || '-'}</td>
                                    <td className="px-3 py-2.5 text-fg-secondary tabular-nums">{c.total} <span className="text-fg-muted">({c.published} live)</span></td>
                                    <td className="px-3 py-2.5 hidden md:table-cell">
                                        {c.published > 0
                                            ? <span className="text-status-success">Yes</span>
                                            : <span className="text-fg-muted" title="Brands with no published console have no public page.">{c.total ? 'No, all drafts' : 'No consoles'}</span>}
                                    </td>
                                </tr>
                            );
                        })}
                        {rows.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-fg-muted">No brands match.</td></tr>}
                    </tbody>
                </table>
            </div>
            <ShowMore shown={Math.min(limit, rows.length)} total={rows.length} onMore={() => setLimit(l => l + 10)} onAll={() => setLimit(Infinity)} />

            {creating && <NewBrandDialog onClose={() => setCreating(false)} />}
        </AdminPage>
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
