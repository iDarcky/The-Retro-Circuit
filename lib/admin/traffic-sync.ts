import type { SupabaseClient } from '@supabase/supabase-js';
import { dayExtras, hasGoatCounterToken, pageHits } from './goatcounter';
import { COUNTING_SINCE, addDays } from './ranges';

/**
 * Copies GoatCounter's numbers into traffic_pages and traffic_days, so the admin reads its own
 * tables and an API hiccup never blanks a page. It runs when an admin page is open and the copy
 * is more than an hour old, picks up from the last finished day, and reads today again each time.
 * The first run has a month to catch up on, so it works in steps: `more` means call it again.
 */

const STEP_DAYS = 10;
/** A run that never reported back (closed tab, timeout) stops blocking after this. */
const CLAIM_MS = 3 * 60 * 1000;

export type SyncResult = { ok: true; more: boolean; busy?: boolean } | { ok: false; reason: 'no-key' | 'no-table' | 'failed'; message?: string };

/** One path per page: no query, no hash, no trailing slash. Null for pages that aren't the public site. */
export function cleanPath(raw: string): string | null {
    let p = raw.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
    if (!p.startsWith('/')) p = `/${p}`;
    if (/^\/(admin|design|login|profile|api)(\/|$)/.test(p)) return null;
    return p.slice(0, 400);
}

/** GoatCounter keeps the browser title; drop the site's name off the end. */
export const cleanTitle = (t: string, path: string) =>
    t.replace(/\s*[|·–-]\s*The Retro Circuit\s*$/i, '').trim().slice(0, 300) || path;

export async function syncTraffic(admin: SupabaseClient): Promise<SyncResult> {
    if (!hasGoatCounterToken()) return { ok: false, reason: 'no-key' };
    const now = new Date();
    const claim = await admin.from('traffic_sync')
        .update({ started_at: now.toISOString() })
        .eq('id', 1)
        .or(`started_at.is.null,started_at.lt.${new Date(now.getTime() - CLAIM_MS).toISOString()}`)
        .select('done_through');
    if (claim.error) return { ok: false, reason: 'no-table', message: claim.error.message };
    if (!claim.data?.length) return { ok: true, more: false, busy: true };

    const today = now.toISOString().slice(0, 10);
    // A day is finished an hour after it ends, once late visits are in.
    const finished = new Date(now.getTime() - 25 * 3600 * 1000).toISOString().slice(0, 10);
    const done: string | null = claim.data[0].done_through;
    try {
        const from = done ? addDays(done, 1) : COUNTING_SINCE;
        const last = addDays(from, STEP_DAYS - 1);
        const to = last < today ? last : today;

        const perPage = new Map<string, { day: string; path: string; title: string; visitors: number }>();
        const totals = new Map<string, number>();
        for (const hit of await pageHits(from, to)) {
            const path = cleanPath(hit.path);
            if (!path) continue;
            for (const d of hit.days) {
                if (!d.count || d.day < from || d.day > to) continue;
                const key = `${d.day} ${path}`;
                const row = perPage.get(key) ?? { day: d.day, path, title: cleanTitle(hit.title, path), visitors: 0 };
                row.visitors += d.count;
                perPage.set(key, row);
                totals.set(d.day, (totals.get(d.day) ?? 0) + d.count);
            }
        }

        const dayRows = [];
        for (let d = from; d <= to; d = addDays(d, 1)) {
            const x = await dayExtras(d);
            const all = totals.get(d) ?? 0;
            const own = Math.round(all * x.ownShare);
            dayRows.push({ day: d, visits: all - own, own, refs: x.refs, synced_at: new Date().toISOString() });
        }

        const rows = [...perPage.values()];
        for (let i = 0; i < rows.length; i += 500) {
            const { error } = await admin.from('traffic_pages').upsert(rows.slice(i, i + 500));
            if (error) throw error;
        }
        const { error } = await admin.from('traffic_days').upsert(dayRows);
        if (error) throw error;

        const through = to < finished ? to : finished;
        const more = to < today;
        await admin.from('traffic_sync').update({
            started_at: null, error: null,
            ...(through >= from ? { done_through: through } : {}),
            ...(more ? {} : { finished_at: new Date().toISOString() }),
        }).eq('id', 1);
        return { ok: true, more };
    } catch (e: any) {
        const message = String(e?.message ?? e).slice(0, 300);
        console.error('[traffic-sync]', message);
        await admin.from('traffic_sync').update({ started_at: null, error: message }).eq('id', 1);
        return { ok: false, reason: 'failed', message };
    }
}
