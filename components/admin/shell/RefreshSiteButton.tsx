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
    const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');

    const run = async () => {
        if (state === 'busy') return;
        setState('busy');
        try {
            await purgeCache();
            setState('done');
        } catch {
            setState('error');
        }
        setTimeout(() => setState('idle'), 4000);
    };

    const label = state === 'busy' ? 'Refreshing…' : state === 'done' ? 'Site refreshed' : state === 'error' ? 'Refresh failed' : 'Refresh site';
    return (
        <button type="button" onClick={run} disabled={state === 'busy'} className={className}
            title={iconOnly ? label : 'Update the homepage, lists, Best, VS and search after your edits'}
            aria-live="polite">
            <RefreshCw size={16} strokeWidth={1.5} aria-hidden="true" className={`shrink-0 ${state === 'busy' ? 'motion-safe:animate-spin' : ''}`} />
            {!iconOnly && <span className={state === 'error' ? 'text-status-error' : state === 'done' ? 'text-status-success' : undefined}>{label}</span>}
        </button>
    );
}
