'use client';

import { useState, useMemo, type FC } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { setLinkApproval, setConsoleLinksApproval } from '../../app/actions/commerce';
import type { LinkReviewConsole } from '../../app/actions/commerce';
import { chipClass } from './kit/stats';
import { ShowMore } from './kit/layout';
import { noAutofill } from './kit/fields';
import { StatusChip, adminInputClass } from './shell/ui';

/* Triage for the 1,332 imported links.
 *
 * None of them were chosen: 821 video reviews pointing at other people's channels, 433
 * vendor links, 78 written reviews, all inherited from a spreadsheet and rendering on
 * live product pages. Nothing is public now, and this is where it earns its way back.
 *
 * Grouped by console rather than listed flat, because the decision is per device: "are
 * these the right links for the Thor" is answerable, "is link 704 of 1332 good" is not.
 * Published consoles sort first, since those are the pages currently showing nothing.
 */

const KIND_LABEL: Record<string, string> = {
    vendor: 'Buy',
    official: 'Official',
    video_review: 'Video',
    written_review: 'Article',
    other: 'Other',
};

const KIND_TONE: Record<string, string> = {
    vendor: 'text-status-success border-line-strong',
    official: 'text-fg border-line-strong',
    video_review: 'text-fg-secondary border-line-strong',
    written_review: 'text-fg-secondary border-line-strong',
    other: 'text-fg-muted border-line',
};

type StatusFilter = 'ALL' | 'PUBLISHED' | 'DRAFT';
type KindFilter = 'ALL' | 'vendor' | 'video_review' | 'written_review';

const LinkReviewClient: FC<{ initial: LinkReviewConsole[] }> = ({ initial }) => {
    const router = useRouter();
    const [rows, setRows] = useState(initial);
    const [busy, setBusy] = useState<string | null>(null);
    const [status, setStatus] = useState<StatusFilter>('PUBLISHED');
    const [kind, setKind] = useState<KindFilter>('ALL');
    const [search, setSearch] = useState('');
    const [openId, setOpenId] = useState<string | null>(initial[0]?.id ?? null);
    const [error, setError] = useState<string | null>(null);
    const [limit, setLimit] = useState(10);

    const totals = useMemo(() => {
        let links = 0, approved = 0;
        for (const c of rows) { links += c.links.length; approved += c.approvedCount; }
        return { links, approved, consoles: rows.length };
    }, [rows]);

    const visible = useMemo(() => rows.filter(c => {
        if (status === 'PUBLISHED' && c.status !== 'published') return false;
        if (status === 'DRAFT' && c.status === 'published') return false;
        if (kind !== 'ALL' && !c.links.some(l => l.kind === kind)) return false;
        const q = search.trim().toLowerCase();
        if (q && !`${c.brand} ${c.name}`.toLowerCase().includes(q)) return false;
        return true;
    }), [rows, status, kind, search]);

    /* Optimistic, because a toggle that waits on a round trip makes triaging a hundred
     * links feel broken. Reverted in place if the write fails. */
    const applyLocal = (consoleId: string, linkIds: string[], approved: boolean) => {
        setRows(prev => prev.map(c => {
            if (c.id !== consoleId) return c;
            const links = c.links.map(l => (linkIds.includes(l.id) ? { ...l, approved } : l));
            return { ...c, links, approvedCount: links.filter(l => l.approved).length };
        }));
    };

    const toggleOne = async (consoleId: string, linkId: string, next: boolean) => {
        setBusy(linkId); setError(null);
        applyLocal(consoleId, [linkId], next);
        const res = await setLinkApproval(linkId, next);
        setBusy(null);
        if (!res.success) {
            applyLocal(consoleId, [linkId], !next);
            setError(res.message ?? 'Could not save that.');
        } else {
            router.refresh();
        }
    };

    const toggleConsole = async (c: LinkReviewConsole, next: boolean, onlyKind?: string) => {
        const ids = c.links.filter(l => !onlyKind || l.kind === onlyKind).map(l => l.id);
        if (ids.length === 0) return;
        setBusy(c.id); setError(null);
        applyLocal(c.id, ids, next);
        const res = await setConsoleLinksApproval(c.id, next, onlyKind);
        setBusy(null);
        if (!res.success) {
            applyLocal(c.id, ids, !next);
            setError(res.message ?? 'Could not save that.');
        } else {
            router.refresh();
        }
    };

    const small = 'h-8 px-3 border text-ds-label font-normal whitespace-nowrap disabled:opacity-40';
    return (
        <div>
            <p className="mb-3 text-ds-caption text-fg-muted">
                {totals.approved} of {totals.links} imported links approved, across {totals.consoles} consoles. Nothing shows on the site until approved, and an approved link appears on that console’s page straight away.
            </p>
            {error && <p className="mb-3 border border-status-error p-3 text-ds-label text-status-error">{error}</p>}

            <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-3">
                <div className="flex flex-wrap gap-1.5">
                    {(['PUBLISHED', 'DRAFT', 'ALL'] as StatusFilter[]).map(st => (
                        <button key={st} type="button" onClick={() => { setStatus(st); setLimit(10); }} className={chipClass(status === st)} aria-pressed={status === st}>
                            {st === 'PUBLISHED' ? 'Live consoles' : st === 'DRAFT' ? 'Not live' : 'All'}
                        </button>
                    ))}
                    <span className="w-px h-8 bg-line mx-1" aria-hidden="true" />
                    {(['ALL', 'vendor', 'video_review', 'written_review'] as KindFilter[]).map(k => (
                        <button key={k} type="button" onClick={() => { setKind(k); setLimit(10); }} className={chipClass(kind === k)} aria-pressed={kind === k}>
                            {k === 'ALL' ? 'Any kind' : KIND_LABEL[k]}
                        </button>
                    ))}
                </div>
                <input type="search" {...noAutofill} aria-label="Filter by name" value={search} onChange={e => { setSearch(e.target.value); setLimit(10); }}
                    placeholder="Filter by name" className={`${adminInputClass} lg:w-64 lg:ml-auto`} />
            </div>

            <div className="border border-line bg-surface-card divide-y divide-line">
                {visible.slice(0, limit).map(c => {
                    const open = openId === c.id;
                    const shown = kind === 'ALL' ? c.links : c.links.filter(l => l.kind === kind);
                    const all = c.approvedCount === c.links.length;
                    return (
                        <div key={c.id}>
                            <div className="flex flex-wrap items-center gap-3 px-4 h-14">
                                <button type="button" onClick={() => setOpenId(open ? null : c.id)} aria-expanded={open}
                                    className="flex items-center gap-2.5 text-left min-w-0 flex-1">
                                    <span className={`text-fg-muted transition-transform ${open ? 'rotate-90' : ''}`} aria-hidden="true">›</span>
                                    <span className="text-ds-caption text-fg-muted shrink-0">{c.brand}</span>
                                    <span className="text-ds-body text-fg truncate">{c.name}</span>
                                    {c.status === 'published' && <StatusChip status="published" />}
                                </button>
                                <span className="font-mono text-ds-caption tabular-nums text-fg-secondary shrink-0">{c.approvedCount} of {c.links.length}</span>
                                <Link href={`/admin/consoles/${c.slug}`} className="text-ds-caption text-fg-secondary hover:text-fg shrink-0">Edit</Link>
                                <button type="button" disabled={busy === c.id} onClick={() => toggleConsole(c, !all)}
                                    className={`${small} border-line-strong text-fg-secondary hover:bg-fg hover:text-surface-page`}>
                                    {all ? 'Hide all' : 'Approve all'}
                                </button>
                            </div>
                            {open && (
                                <ul className="border-t border-line divide-y divide-line bg-surface-page">
                                    {shown.map(l => (
                                        <li key={l.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5 pl-10">
                                            <span className={`text-ds-caption border px-1.5 shrink-0 ${KIND_TONE[l.kind] ?? KIND_TONE.other}`}>{KIND_LABEL[l.kind] ?? l.kind}</span>
                                            <span className="text-ds-label font-normal text-fg-secondary truncate min-w-0 flex-1">
                                                {l.label || <span className="text-fg-muted">No label</span>}
                                            </span>
                                            <a href={l.url} target="_blank" rel="noopener noreferrer" title={l.url}
                                                className="font-mono text-ds-caption text-fg-muted hover:text-fg truncate max-w-[240px] shrink-0">{l.domain} ↗</a>
                                            <button type="button" disabled={busy === l.id} onClick={() => toggleOne(c.id, l.id, !l.approved)} aria-pressed={l.approved}
                                                className={`${small} ${l.approved ? 'border-status-success text-status-success' : 'border-line-strong text-fg-secondary hover:text-fg hover:border-fg-muted'}`}>
                                                {l.approved ? 'Approved' : 'Approve'}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    );
                })}
                {visible.length === 0 && <p className="p-8 text-center text-ds-label text-fg-muted">No consoles match those filters.</p>}
            </div>
            <ShowMore shown={Math.min(limit, visible.length)} total={visible.length} onMore={() => setLimit(l => l + 10)} onAll={() => setLimit(Infinity)} />
        </div>
    );
};

export default LinkReviewClient;
