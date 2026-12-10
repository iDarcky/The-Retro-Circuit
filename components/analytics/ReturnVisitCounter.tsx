'use client';

import { useEffect } from 'react';
import { logEvent } from '@/lib/analytics/events';

/* Counts new vs returning visitors without an id (owner, 2026-12-10).
 *
 * The browser keeps one thing: the date of its last visit (`trc-last-visit`, YYYY-MM-DD).
 * On the first page of a day we log one `visit` event saying whether that date existed and
 * how many days ago it was, then store today's date. No id, nothing that tells two people
 * apart, and the date is overwritten each day. Owner browsers, bots and previews are
 * skipped by logEvent. Described in content/legal/privacy.md. */
const KEY = 'trc-last-visit';

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function ReturnVisitCounter() {
    useEffect(() => {
        try {
            const today = ymd(new Date());
            const last = localStorage.getItem(KEY);
            if (last === today) return; // already counted today
            localStorage.setItem(KEY, today);
            const days = last && /^\d{4}-\d{2}-\d{2}$/.test(last)
                ? Math.max(1, Math.round((Date.parse(today) - Date.parse(last)) / 86_400_000))
                : null;
            logEvent('visit', { returning: days != null, days });
        } catch {
            // Private mode or storage blocked: count nothing.
        }
    }, []);
    return null;
}
