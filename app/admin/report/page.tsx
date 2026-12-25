import { redirect } from 'next/navigation';
import { createClient } from '../../../lib/supabase/server';
import { fetchCatalogue, fetchStats } from '../../actions/admin-stats';
import ConsoleReportClient from '../../../components/admin/ConsoleReportClient';
import { AdminPage, AdminTitle, Crumbs } from '../../../components/admin/shell/ui';

/* How far the live consoles are from done, and which ones people actually visit. */

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Console report | Admin' };

export default async function ConsoleReportPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const { show } = await searchParams;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin') redirect('/');

    const [stats, catalogue] = await Promise.all([fetchStats(), fetchCatalogue()]);

    return (
        <AdminPage>
            <Crumbs items={[{ label: 'Hub', href: '/admin' }, { label: 'Console report' }]} />
            <AdminTitle sub="What each live console still needs, most visited first.">Console report</AdminTitle>
            {!stats || !catalogue ? (
                <p className="border border-line bg-surface-card p-5 text-ds-label font-normal text-fg-muted">Couldn’t read the report right now.</p>
            ) : (
                <ConsoleReportClient stats={stats} consoles={catalogue.filter(c => c.status === 'published')} show={typeof show === 'string' ? show : undefined} />
            )}
        </AdminPage>
    );
}
