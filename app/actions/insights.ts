'use server';

import { createClient } from '../../lib/supabase/server';
import { createAdminClient } from '../../lib/supabase/admin';
import { QUESTIONS } from '../../lib/finder/questions';

/* "What people look for" (/admin/insights): the site_events log turned into short lists.
 * site_events is insert-only for the public, so it is read with the service client after
 * the admin check. */

export interface Count { label: string; n: number; extra?: string }

export interface Insights {
    days: number;
    total: number;
    searches: number;
    topSearches: Count[];
    noResults: Count[];
    finderSteps: { step: number; question: string; answers: number; top: string }[];
    finderResults: number;
    finderNoMatch: number;
    finderPicks: Count[];
    vsPairs: Count[];
    notFound: Count[];
    via: Count[];
}

async function isAdmin(): Promise<boolean> {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    return profile?.role === 'admin';
}

const top = (m: Map<string, number>, n = 15, extra?: Map<string, string>): Count[] =>
    [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([label, c]) => ({ label, n: c, extra: extra?.get(label) }));

const bump = (m: Map<string, number>, k: string | null | undefined) => {
    if (!k) return;
    m.set(k, (m.get(k) ?? 0) + 1);
};

// Paths that are only ever bots probing for other software, so the 404 list stays useful.
const PROBE = /\.(php|asp|aspx|env|git|sql|bak|xml|txt|ini|cgi)(\?|$)|wp-|wordpress|xmlrpc|\/\.well-known|\/cgi-bin|phpmyadmin/i;

export async function fetchInsights(days = 30): Promise<Insights | null> {
    if (!(await isAdmin())) return null;
    const admin = createAdminClient();
    const since = new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();

    const rows: { name: string; props: any }[] = [];
    for (let page = 0; page < 50; page++) {
        const { data, error } = await admin.from('site_events')
            .select('name, props')
            .gte('created_at', since)
            .order('id', { ascending: true })
            .range(page * 1000, page * 1000 + 999);
        if (error) return null;
        rows.push(...(data ?? []));
        if (!data || data.length < 1000) break;
    }
    const { data: clicks } = await admin.from('outbound_clicks')
        .select('via').gte('created_at', since).eq('is_shop', true).limit(50000);

    const searches = new Map<string, number>();
    const searchTo = new Map<string, string>();
    const none = new Map<string, number>();
    const answers = new Map<number, Map<string, number>>();
    const picks = new Map<string, number>();
    const pairs = new Map<string, number>();
    const missing = new Map<string, number>();
    const missingFrom = new Map<string, string>();
    let searchCount = 0, finderResults = 0, finderNoMatch = 0;

    for (const r of rows) {
        const p = r.props ?? {};
        switch (r.name) {
            case 'search': {
                searchCount++;
                const q = String(p.q ?? '').trim();
                bump(searches, q);
                if (p.results === 0) bump(none, q);
                if (p.to && !searchTo.has(q)) searchTo.set(q, String(p.to));
                break;
            }
            case 'search_none': bump(none, String(p.q ?? '').trim()); break;
            case 'finder_answer': {
                const step = Number(p.step);
                if (!step) break;
                const m = answers.get(step) ?? new Map<string, number>();
                bump(m, String(p.answer ?? ''));
                answers.set(step, m);
                break;
            }
            case 'finder_results': finderResults++; if (!p.count) finderNoMatch++; break;
            case 'finder_pick': if (p.slug) bump(picks, `${p.slug} (${p.action})`); break;
            case 'vs_pick': if (p.a && p.b) bump(pairs, [p.a, p.b].sort().join(' vs ')); break;
            case 'not_found': {
                const url = String(p.url ?? '');
                if (!url || PROBE.test(url)) break;
                bump(missing, url);
                if (p.from && !missingFrom.has(url)) missingFrom.set(url, `from ${p.from}`);
                break;
            }
        }
    }

    // Answer ids to the labels people saw.
    const labelOf = (step: number, id: string) => {
        const q = QUESTIONS[step - 1];
        return id.split(',').map((x) => q?.options.find((o) => o.id === x)?.label ?? x).join(', ');
    };
    const finderSteps = QUESTIONS.map((q, i) => {
        const m = answers.get(i + 1) ?? new Map<string, number>();
        const n = [...m.values()].reduce((a, b) => a + b, 0);
        const best = [...m.entries()].sort((a, b) => b[1] - a[1])[0];
        return { step: i + 1, question: q.question, answers: n, top: best ? `${labelOf(i + 1, best[0])} (${best[1]})` : '' };
    });

    const via = new Map<string, number>();
    for (const c of clicks ?? []) bump(via, (c as any).via ?? 'none');
    const VIA_LABEL: Record<string, string> = { finder: 'After the Finder', search: 'After a search', vs: 'After VS', none: 'Straight from a page' };

    return {
        days,
        total: rows.length,
        searches: searchCount,
        topSearches: top(searches, 20, searchTo),
        noResults: top(none, 20),
        finderSteps,
        finderResults,
        finderNoMatch,
        finderPicks: top(picks, 10),
        vsPairs: top(pairs, 15),
        notFound: top(missing, 20, missingFrom),
        via: top(via, 4).map((c) => ({ ...c, label: VIA_LABEL[c.label] ?? c.label })),
    };
}
