import { redirect } from 'next/navigation';
import { createClient } from '../../../lib/supabase/server';
import { fetchConsoleReport } from '../../actions/admin-hub';
import ConsoleReportClient from '../../../components/admin/ConsoleReportClient';
import { AdminPage, AdminTitle, Crumbs } from '../../../components/admin/shell/ui';
import { StatRow, StatTile } from '../../../components/admin/kit/stats';

/* How far the catalogue is from done, and which consoles people actually visit. */

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Console report | Admin' };

export default async function ConsoleReportPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin') redirect('/');

    const report = await fetchConsoleReport(30);

    return (
        <AdminPage>
            <Crumbs items={[{ label: 'Hub', href: '/admin' }, { label: 'Console report' }]} />
            <AdminTitle sub="Which consoles are done, and which ones people visit. Visits are the last 30 days.">Console report</AdminTitle>
            {report === null ? (
                <p className="border border-line bg-surface-card p-5 text-ds-label font-normal text-fg-muted">Couldn’t read the report right now.</p>
            ) : (
                <>
                    <StatRow cols={3}>
                        <StatTile label="Done" value={report.done} tone="success"
                            sub={<span className="text-ds-caption text-fg-muted">Published, checked, photo, price and a buy link</span>} />
                        <StatTile label="Published, not done" value={report.notDone}
                            sub={<span className="text-ds-caption text-fg-muted">Something on the list below is missing</span>} />
                        <StatTile label="Drafts" value={report.drafts}
                            sub={<span className="text-ds-caption text-fg-muted">Not on the site yet</span>} />
                    </StatRow>
                    <ConsoleReportClient rows={report.rows} />
                </>
            )}
        </AdminPage>
    );
}
