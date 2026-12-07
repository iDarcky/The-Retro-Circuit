import { redirect } from 'next/navigation';
import { createClient } from '../../../lib/supabase/server';
import { fetchInsightsData } from '../../actions/insights';
import InsightsClient from '../../../components/admin/InsightsClient';
import { AdminPage, AdminTitle, Crumbs } from '../../../components/admin/shell/ui';

/* Insights: buy clicks, visitors, what people look for and earnings on one page. It
 * replaced "Buy clicks" (/admin/revenue) and "What people look for" (owner, 2026-12-07). */

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Insights | Admin' };

export default async function InsightsPage({ searchParams }: { searchParams: Promise<{ day?: string; range?: string }> }) {
    const { day, range } = await searchParams;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin') redirect('/');

    const data = await fetchInsightsData();

    return (
        <AdminPage>
            <Crumbs items={[{ label: 'Hub', href: '/admin' }, { label: 'Insights' }]} />
            <AdminTitle sub="What visitors buy, look for and can’t find. Each box says what to do with it. Live site only.">Insights</AdminTitle>
            {data === null ? (
                <p className="border border-line bg-surface-card p-5 text-ds-label font-normal text-fg-muted">Couldn’t read the numbers right now.</p>
            ) : (
                <InsightsClient data={data} initialDay={typeof day === 'string' ? day : null} initialRange={range === '7' ? 7 : 30} />
            )}
        </AdminPage>
    );
}
