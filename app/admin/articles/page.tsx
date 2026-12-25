import { redirect } from 'next/navigation';
import { createClient } from '../../../lib/supabase/server';
import { fetchStats } from '../../actions/admin-stats';
import ArticlesClient, { type ArticleRow } from '../../../components/admin/ArticlesClient';
import { AdminPage } from '../../../components/admin/shell/ui';
import { COUNTING_SINCE, makeRange } from '../../../lib/admin/ranges';
import { writtenRows } from '../../../lib/admin/stats';

/* Everything written for the site, drafts included, with how it is read. Drafts never reach the
 * live site: they are left out of /news, the article routes and the sitemap on production.
 * Preview opens one here in the admin, behind the login. Publishing is a change to the article
 * file (draft: false), so it goes through a pull request like any other change. */

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Articles | Admin' };

export default async function AdminArticlesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const { show } = await searchParams;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin') redirect('/');

    const stats = await fetchStats();
    if (!stats) return <AdminPage><p className="border border-line bg-surface-card p-5 text-ds-label font-normal text-fg-muted">Couldn’t read the articles right now.</p></AdminPage>;

    const week = new Map(writtenRows(stats, makeRange('7', stats.today), null).map(w => [w.path, w.opened]));
    const all = new Map(writtenRows(stats, { kind: 'all', from: COUNTING_SINCE, to: stats.today }, null).map(w => [w.path, w]));
    const rows: ArticleRow[] = stats.written.map(w => {
        const a = all.get(w.path);
        return {
            path: w.path, title: w.title, kind: w.kind, label: w.label, draft: w.draft, date: w.edited ?? w.date, edited: !!w.edited,
            week: week.get(w.path) ?? 0, all: a?.opened ?? 0, opens: a?.opens ?? 0, done: a?.done ?? 0, secs: a?.timed ? a.secs / a.timed : 0, buys: a?.buys ?? 0,
        };
    });
    const freshness = stats.traffic && { hasKey: stats.traffic.hasKey, stale: stats.traffic.stale, syncedAt: stats.traffic.syncedAt };

    return <ArticlesClient rows={rows} freshness={freshness} readSince={stats.reading.find(r => r.opens)?.day ?? null} show={typeof show === 'string' ? show : undefined} />;
}
