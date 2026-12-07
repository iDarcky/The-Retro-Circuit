'use client';

import { useEffect } from 'react';
import { logEvent } from '@/lib/analytics/events';

/** Saves the address of a page that doesn't exist, and which site linked to it. */
export function NotFoundLogger() {
    useEffect(() => {
        let from: string | null = null;
        try {
            from = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : null;
        } catch { /* bad referrer */ }
        logEvent('not_found', { url: window.location.pathname + window.location.search, from });
    }, []);
    return null;
}
