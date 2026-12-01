'use client';

/* The /admin/reports inbox: "Suggest a fix" submissions, newest first, filtered by
 * status. Mark one fixed once the data is corrected, or dismiss it. Both can be undone
 * with Reopen. Admin keeps the Swiss style on purpose. */

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { updateErrorReport, type ErrorReport, type ReportStatus } from '@/app/actions/error-reports';

const FILTERS: { id: ReportStatus | 'all'; label: string }[] = [
    { id: 'new', label: 'New' },
    { id: 'fixed', label: 'Fixed' },
    { id: 'dismissed', label: 'Dismissed' },
    { id: 'all', label: 'All' },
];

const STATUS_STYLE: Record<ReportStatus, string> = {
    new: 'text-violet-400 border-violet-500/40',
    fixed: 'text-emerald-400 border-emerald-500/40',
    dismissed: 'text-gray-500 border-gray-700',
};

const btn = 'font-mono text-xs px-3 py-1.5 border transition-colors disabled:opacity-40';

function when(iso: string) {
    return new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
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
    const editHref = r.target_type === 'console' ? `/admin/consoles/${r.target_slug}` : '/admin/fabricators';

    return (
        <li className="border border-white/10 bg-black/40 p-4 md:p-5">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <span className={`px-2 py-0.5 border ${STATUS_STYLE[r.status]}`}>{r.status}</span>
                <span className="px-2 py-0.5 border border-white/10 text-gray-400">{r.target_type === 'console' ? 'Console' : 'Brand'}</span>
                <span className="text-gray-600">{when(r.created_at)}</span>
                <span className="text-gray-700">#{r.id}</span>
            </div>

            <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <Link href={publicHref} target="_blank" className="text-white font-semibold hover:text-violet-400 transition-colors">
                    {r.target_name || r.target_slug}
                </Link>
                {r.variant_name && <span className="font-mono text-xs text-gray-500">{r.variant_name}</span>}
                <Link href={editHref} className="font-mono text-xs text-gray-500 hover:text-white underline underline-offset-2">Edit</Link>
            </div>

            <dl className="mt-3 grid gap-3 sm:grid-cols-[140px_1fr] text-sm">
                <dt className="font-mono text-xs text-gray-500">About</dt>
                <dd className="text-gray-200">{r.field}</dd>
                <dt className="font-mono text-xs text-gray-500">What is wrong</dt>
                <dd className="text-gray-200 whitespace-pre-line break-words">{r.problem}</dd>
                {r.suggested_fix && (<>
                    <dt className="font-mono text-xs text-gray-500">Correct value</dt>
                    <dd className="text-emerald-300 break-words">{r.suggested_fix}</dd>
                </>)}
                {r.source_url && (<>
                    <dt className="font-mono text-xs text-gray-500">Source</dt>
                    <dd className="break-all"><a href={r.source_url} target="_blank" rel="noopener noreferrer nofollow" className="text-violet-400 hover:text-violet-300 underline underline-offset-2">{r.source_url}</a></dd>
                </>)}
                {r.email && (<>
                    <dt className="font-mono text-xs text-gray-500">Email</dt>
                    <dd className="break-all"><a href={`mailto:${r.email}`} className="text-gray-300 hover:text-white underline underline-offset-2">{r.email}</a></dd>
                </>)}
            </dl>

            <div className="mt-4 flex flex-col md:flex-row md:items-end gap-3">
                <label className="flex-1 flex flex-col gap-1">
                    <span className="font-mono text-xs text-gray-500">Note (only you see this)</span>
                    <input
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        maxLength={1000}
                        className="bg-black border border-white/20 px-3 py-2 text-sm font-mono text-gray-200 focus:border-violet-500 focus:outline-none"
                        placeholder="What you changed, or why not"
                    />
                </label>
                <div className="flex gap-2 shrink-0">
                    {r.status !== 'fixed' && (
                        <button type="button" disabled={pending} onClick={() => set('fixed')} className={`${btn} text-emerald-400 border-emerald-500/40 hover:bg-emerald-950/40`}>Mark fixed</button>
                    )}
                    {r.status !== 'dismissed' && (
                        <button type="button" disabled={pending} onClick={() => set('dismissed')} className={`${btn} text-gray-400 border-white/20 hover:bg-white/5`}>Dismiss</button>
                    )}
                    {r.status !== 'new' && (
                        <button type="button" disabled={pending} onClick={() => set('new')} className={`${btn} text-violet-400 border-violet-500/40 hover:bg-violet-950/40`}>Reopen</button>
                    )}
                    {r.status !== 'new' && note !== (r.admin_note ?? '') && (
                        <button type="button" disabled={pending} onClick={() => set(r.status)} className={`${btn} text-white border-white/30 hover:bg-white/5`}>Save note</button>
                    )}
                </div>
            </div>
            {r.resolved_at && <p className="mt-2 font-mono text-xs text-gray-600">Closed {when(r.resolved_at)}</p>}
            {err && <p className="mt-2 font-mono text-xs text-red-400">{err}</p>}
        </li>
    );
}

export default function ReportsManager({ reports }: { reports: ErrorReport[] }) {
    const [filter, setFilter] = useState<ReportStatus | 'all'>('new');
    const counts = useMemo(() => {
        const c: Record<string, number> = { all: reports.length, new: 0, fixed: 0, dismissed: 0 };
        for (const r of reports) c[r.status] += 1;
        return c;
    }, [reports]);
    const shown = filter === 'all' ? reports : reports.filter((r) => r.status === filter);

    return (
        <div className="max-w-5xl mx-auto px-6 pb-16">
            <div className="flex flex-wrap gap-0 border-b border-white/10 mb-6" role="tablist">
                {FILTERS.map((f) => (
                    <button
                        key={f.id}
                        type="button"
                        role="tab"
                        aria-selected={filter === f.id}
                        onClick={() => setFilter(f.id)}
                        className={`px-4 py-3 -mb-px font-mono text-xs border-b-2 transition-colors ${
                            filter === f.id ? 'border-violet-500 text-white' : 'border-transparent text-gray-500 hover:text-white'
                        }`}
                    >
                        {f.label} <span className="text-gray-600">{counts[f.id]}</span>
                    </button>
                ))}
            </div>

            {shown.length === 0 ? (
                <div className="border border-white/10 py-12 text-center font-mono text-xs text-gray-500">
                    {filter === 'new' ? 'Nothing new. Reports from "Suggest a fix" will show up here.' : 'No reports here.'}
                </div>
            ) : (
                <ul className="space-y-3">
                    {shown.map((r) => <ReportCard key={r.id} r={r} />)}
                </ul>
            )}
        </div>
    );
}
