import { redirect } from 'next/navigation';
import { createClient } from '../../../lib/supabase/server';
import { fetchCatalogue, fetchInsightExtras, fetchStats } from '../../actions/admin-stats';
import InsightsClient from '../../../components/admin/InsightsClient';
import { AdminPage } from '../../../components/admin/shell/ui';

/* Insights: visitors, articles, buy clicks, what people look for, Google and earnings, in tabs. It
 * replaced "Buy clicks" (/admin/revenue) and "What people look for" (owner, 2026-12-07). */

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Insights | Admin' };

const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : undefined);

export default async function InsightsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const q = await searchParams;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin') redirect('/');

    const [stats, extras, catalogue] = await Promise.all([fetchStats(), fetchInsightExtras(), fetchCatalogue()]);

    return (
        <AdminPage>
            {stats === null ? (
                <p className="border border-line bg-surface-card p-5 text-ds-label font-normal text-fg-muted">Couldn’t read the numbers right now.</p>
            ) : (
                <InsightsClient stats={stats} extras={extras} consoles={(catalogue ?? []).filter(c => c.status === 'published')}
                    start={{ tab: one(q.tab), page: one(q.page), range: one(q.range), from: one(q.from), to: one(q.to), day: one(q.day) }} />
            )}
        </AdminPage>
    );
}
