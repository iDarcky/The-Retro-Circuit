'use client';

/* The /admin/reports inbox: "Suggest a fix" submissions, newest first, filtered by
 * status. Mark one fixed once the data is corrected, or dismiss it. Both can be undone
 * with Reopen. */

import { useMemo, useState, useTransition } from 'react';
import Link from './shell/AdminLink';
import { useRouter } from 'next/navigation';
import { updateErrorReport, type ErrorReport, type ReportStatus } from '@/app/actions/error-reports';
import { StatRow, StatTile, chipClass } from './kit/stats';
import { MoreRows } from './kit/table';
import { noAutofill } from './kit/fields';
import { adminInputClass, outlineBtn } from './shell/ui';

const FILTERS: { id: ReportStatus | 'all'; label: string }[] = [
    { id: 'new', label: 'New' },
    { id: 'fixed', label: 'Fixed' },
    { id: 'dismissed', label: 'Dismissed' },
    { id: 'all', label: 'All' },
];

const STATUS_STYLE: Record<ReportStatus, string> = {
    new: 'text-status-warning border-amber-400/40',
    fixed: 'text-status-success border-emerald-400/40',
    dismissed: 'text-fg-muted border-line-strong',
};
const STATUS_LABEL: Record<ReportStatus, string> = { new: 'New', fixed: 'Fixed', dismissed: 'Dismissed' };

const btn = 'h-9 px-3 border text-ds-label font-normal whitespace-nowrap disabled:opacity-40';

function when(iso: string) {
    return new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Bucharest' });
}

/** "4 hours", "2 days": the middle one of the times it took to close a report. */
function usualAnswer(reports: ErrorReport[]): string | null {
    const hours = reports.filter(r => r.resolved_at).map(r => (Date.parse(r.resolved_at!) - Date.parse(r.created_at)) / 3_600_000).sort((a, b) => a - b);
    if (!hours.length) return null;
    const h = hours[Math.floor(hours.length / 2)];
    const say = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;
    return h < 1 ? 'Under an hour' : h < 36 ? say(Math.round(h), 'hour') : say(Math.round(h / 24), 'day');
}

function ReportCard({ r }: { r: ErrorReport }) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [note, setNote] = useState(r.admin_note ?? '');
    const [err, setErr] = useState<string | null>(null);

    const set = (status: ReportStatus) => start(async () => {
        setErr(null);
        try {
            await updateErrorReport(r.id, status, note);
            router.refresh();
        } catch (e) {
            setErr(e instanceof Error ? e.message : 'Update failed');
        }
    });

    const publicHref = r.target_type === 'console' ? `/consoles/${r.target_slug}` : `/fabricators/${r.target_slug}`;
    const editHref = r.target_type === 'console' ? `/admin/consoles/${r.target_slug}` : `/admin/fabricators/${r.target_slug}`;

    return (
        <li className="p-5">
            <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center h-6 px-2 border text-ds-caption ${STATUS_STYLE[r.status]}`}>{STATUS_LABEL[r.status]}</span>
                <span className="inline-flex items-center h-6 px-2 border border-line text-ds-caption text-fg-secondary">{r.target_type === 'console' ? 'Console' : 'Brand'}</span>
                <span className="text-ds-caption text-fg-muted">{when(r.created_at)}</span>
            </div>

            <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <Link href={editHref} className="text-ds-body-lg font-semibold text-fg hover:text-page-2">{r.target_name || r.target_slug}</Link>
                {r.variant_name && <span className="text-ds-label font-normal text-fg-secondary">{r.variant_name}</span>}
                <Link href={publicHref} target="_blank" className="text-ds-caption text-fg-muted hover:text-fg">View page ↗</Link>
            </div>

            <dl className="mt-3 grid gap-x-4 gap-y-2 sm:grid-cols-[140px_1fr] text-ds-body">
                <dt className="text-ds-label font-normal text-fg-muted">About</dt>
                <dd className="text-fg">{r.field}</dd>
                <dt className="text-ds-label font-normal text-fg-muted">What is wrong</dt>
                <dd className="text-fg whitespace-pre-line break-words">{r.problem}</dd>
                {r.suggested_fix && (<>
                    <dt className="text-ds-label font-normal text-fg-muted">Correct value</dt>
                    <dd className="text-status-success break-words">{r.suggested_fix}</dd>
                </>)}
                {r.source_url && (<>
                    <dt className="text-ds-label font-normal text-fg-muted">Source</dt>
                    <dd className="break-all"><a href={r.source_url} target="_blank" rel="noopener noreferrer nofollow" className="text-fg-secondary hover:text-fg underline underline-offset-2">{r.source_url}</a></dd>
                </>)}
                {r.email && (<>
                    <dt className="text-ds-label font-normal text-fg-muted">Email</dt>
                    <dd className="break-all"><a href={`mailto:${r.email}`} className="text-fg-secondary hover:text-fg underline underline-offset-2">{r.email}</a></dd>
                </>)}
            </dl>

            <div className="mt-4 flex flex-col md:flex-row md:items-end gap-3">
                <label className="flex-1 flex flex-col gap-1.5">
                    <span className="text-ds-label font-normal text-fg-secondary">Note, only you see this</span>
                    <input type="search" {...noAutofill} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000}
                        className={adminInputClass} placeholder="What you changed, or why not" />
                </label>
                <div className="flex flex-wrap gap-2 shrink-0">
                    <Link href={editHref} className={`${outlineBtn} h-9 px-3 font-normal`}>Open in the editor</Link>
                    {r.status !== 'fixed' && (
                        <button type="button" disabled={pending} onClick={() => set('fixed')} className={`${btn} border-status-success text-status-success hover:bg-status-success hover:text-surface-page`}>Mark fixed</button>
                    )}
                    {r.status !== 'dismissed' && (
                        <button type="button" disabled={pending} onClick={() => set('dismissed')} className={`${btn} border-line-strong text-fg-secondary hover:bg-fg hover:text-surface-page`}>Dismiss</button>
                    )}
                    {r.status !== 'new' && (
                        <button type="button" disabled={pending} onClick={() => set('new')} className={`${btn} border-line-strong text-fg-secondary hover:bg-fg hover:text-surface-page`}>Reopen</button>
                    )}
                    {r.status !== 'new' && note !== (r.admin_note ?? '') && (
                        <button type="button" disabled={pending} onClick={() => set(r.status)} className={`${btn} border-fg text-fg hover:bg-fg hover:text-surface-page`}>Save note</button>
                    )}
                </div>
            </div>
            {r.resolved_at && <p className="mt-2 text-ds-caption text-fg-muted">Closed {when(r.resolved_at)}</p>}
            {err && <p className="mt-2 text-ds-caption text-status-error">{err}</p>}
        </li>
    );
}

export default function ReportsManager({ reports }: { reports: ErrorReport[] }) {
    const [filter, setFilter] = useState<ReportStatus | 'all'>('new');
    const [limit, setLimit] = useState(10);
    const counts = useMemo(() => {
        const c: Record<string, number> = { all: reports.length, new: 0, fixed: 0, dismissed: 0 };
        for (const r of reports) c[r.status] += 1;
        return c;
    }, [reports]);
    const shown = filter === 'all' ? reports : reports.filter((r) => r.status === filter);

    const pick = (f: ReportStatus | 'all') => { setFilter(f); setLimit(10); };
    const answer = usualAnswer(reports);
    const tile = (f: ReportStatus) => ({ on: filter === f, onClick: () => pick(f) });

    return (
        <>
            <StatRow>
                <StatTile label="New" value={counts.new} tone={counts.new ? 'warning' : undefined} sub={counts.new ? 'Waiting for you' : 'Nothing waiting for you'} {...tile('new')} />
                <StatTile label="Fixed" value={counts.fixed} sub="Corrected on the site" {...tile('fixed')} />
                <StatTile label="Dismissed" value={counts.dismissed} sub="Nothing to correct" {...tile('dismissed')} />
                <StatTile label="Usual time to answer" value={<span className="text-[22px] sm:text-[24px]">{answer ?? '–'}</span>} sub={answer ? 'From sent to closed' : 'Counts from the first one you close'} />
            </StatRow>
            <section className="mt-4 border border-line bg-surface-card">
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-2.5 min-h-[53px] border-b border-line">
                    <h2 className="text-ds-body font-semibold text-fg">Inbox</h2>
                    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Which reports to list">
                        {FILTERS.map((f) => (
                            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => pick(f.id)} className={chipClass(filter === f.id)}>
                                {f.label} <span className="ml-1 tabular-nums opacity-70">{counts[f.id]}</span>
                            </button>
                        ))}
                    </div>
                </div>
                {shown.length === 0 ? (
                    <p className="px-5 py-12 text-center text-ds-label font-normal text-fg-muted">
                        {!reports.length ? 'Nobody has sent a report yet. They show up here when a visitor presses “Suggest a fix” on a console or brand page.'
                            : filter === 'new' ? 'Nothing new. Reports from “Suggest a fix” show up here.' : 'No reports here.'}
                    </p>
                ) : (
                    <>
                        <ul className="divide-y divide-line">
                            {shown.slice(0, limit).map((r) => <ReportCard key={r.id} r={r} />)}
                        </ul>
                        <MoreRows shown={limit} total={shown.length} step={10} onMore={() => setLimit(l => l + 10)} />
                    </>
                )}
            </section>
        </>
    );
}
