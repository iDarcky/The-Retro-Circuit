'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { purgeCache } from '../../../app/actions/revalidate';

/* "Refresh site": click once after a batch of edits.
 *
 * A save refreshes only that console's own page and its VS pages, so an editing session
 * doesn't make Vercel rebuild the whole site after every autosave (Fluid CPU). This
 * brings the homepage, lists, brand pages, Best, filters, every VS page, search and the
 * sitemap up to date. Publishing or unpublishing still refreshes all of that by itself. */
export default function RefreshSiteButton({ className, iconOnly }: { className: string; iconOnly?: boolean }) {
    const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error' | 'stale'>('idle');

    const run = async () => {
        if (state === 'busy') return;
        setState('busy');
        let next: 'done' | 'error' | 'stale' = 'done';
        try {
            await purgeCache();
        } catch (e) {
            // A deploy since this tab opened renames the server's actions, so the old tab's
            // call is refused ("Server Action ... was not found"). A deploy rebuilds every
            // page anyway; the fix is just reloading the admin.
            const msg = e instanceof Error ? e.message : String(e);
            next = /server action|failed-to-find|deployment/i.test(msg) ? 'stale' : 'error';
            console.error('[Refresh site]', msg);
        }
        setState(next);
        setTimeout(() => setState('idle'), next === 'stale' ? 10000 : 4000);
    };

    const label = state === 'busy' ? 'Refreshing…'
        : state === 'done' ? 'Site refreshed'
        : state === 'stale' ? 'Site was updated: reload this page'
        : state === 'error' ? 'Refresh failed'
        : 'Refresh site';
    return (
        <button type="button" onClick={run} disabled={state === 'busy'} className={className}
            title={iconOnly ? label : 'Update the homepage, lists, Best, VS and search after your edits'}
            aria-live="polite">
            <RefreshCw size={16} strokeWidth={1.5} aria-hidden="true" className={`shrink-0 ${state === 'busy' ? 'motion-safe:animate-spin' : ''}`} />
            {!iconOnly && <span className={state === 'error' || state === 'stale' ? 'text-status-error' : state === 'done' ? 'text-status-success' : undefined}>{label}</span>}
        </button>
    );
}
