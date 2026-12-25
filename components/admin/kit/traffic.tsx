'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import { refreshTraffic } from '../../../app/actions/admin-stats';
import type { Freshness } from '../../../lib/admin/stats';

/** "3 minutes ago", from an ISO time. */
function ago(iso: string, now: number): string {
    const m = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
    if (m < 1) return 'just now';
    if (m < 60) return `${m} minute${m === 1 ? '' : 's'} ago`;
    const h = Math.round(m / 60);
    return h < 24 ? `${h} hour${h === 1 ? '' : 's'} ago` : `${Math.round(h / 24)} day${h < 36 ? '' : 's'} ago`;
}

/**
 * How fresh the visitor numbers are. They are our own copy of GoatCounter's (its API blanks out
 * at times), brought up to date from here when the copy is over an hour old, so nothing runs
 * while nobody looks. The first copy takes a few rounds.
 */
export default function TrafficNote({ traffic, className = '' }: { traffic: Freshness | null; className?: string }) {
    const router = useRouter();
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState<string | null>(null);
    const [now, setNow] = useState<number | null>(null);
    const started = useRef(false);

    const run = useCallback(async () => {
        setBusy(true);
        setProblem(null);
        try {
            for (let i = 0; i < 12; i++) {
                const r = await refreshTraffic();
                if (!r.ok) { setProblem(r.message ?? 'GoatCounter didn’t answer.'); break; }
                if (!r.more) break;
            }
        } catch {
            setProblem('GoatCounter didn’t answer.');
        }
        setBusy(false);
        setNow(Date.now());
        router.refresh();
    }, [router]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- the clock is only known in the browser
        setNow(Date.now());
        if (started.current || !traffic?.hasKey || !traffic.stale) return;
        started.current = true;
        void run();
    }, [traffic, run]);

    if (!traffic || !traffic.hasKey) {
        return (
            <p className={`border border-line bg-surface-card px-5 py-3 text-ds-label font-normal text-fg-secondary ${className}`}>
                {traffic
                    ? 'No visitor numbers on this copy of the site: the GoatCounter key is only on the live site. They fill in there by themselves.'
                    : 'Couldn’t read the visitor numbers right now. Everything else on this page still works.'}
            </p>
        );
    }
    return (
        <p className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-ds-caption text-fg-muted ${className}`} role="status">
            <span>
                {busy ? (traffic.syncedAt ? 'Updating the visitor numbers…' : 'Copying the visitor numbers for the first time, this takes a minute…')
                    : problem ? `Visitor numbers not updated: ${problem}`
                        : traffic.syncedAt && now ? `Visitor numbers updated ${ago(traffic.syncedAt, now)}.` : 'Visitor numbers from GoatCounter.'}
                {' '}Someone who opens three pages counts three times. Your own visits from Romania are taken out of the site’s totals, not out of single pages.
            </span>
            {!busy && (
                <button type="button" onClick={() => void run()} className="inline-flex items-center gap-1.5 text-fg-secondary hover:text-fg">
                    <RefreshCw size={12} strokeWidth={1.5} aria-hidden="true" /> Update now
                </button>
            )}
        </p>
    );
}
