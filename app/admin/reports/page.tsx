import { redirect } from 'next/navigation';
import { createClient } from '../../../lib/supabase/server';
import { fetchErrorReports } from '../../actions/error-reports';
import ReportsManager from '../../../components/admin/ReportsManager';
import { AdminPage, AdminTitle, Crumbs } from '../../../components/admin/shell/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Reports | Admin' };

export default async function ReportsPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin') redirect('/');

    const reports = await fetchErrorReports();

    return (
        <AdminPage>
            <Crumbs items={[{ label: 'Hub', href: '/admin' }, { label: 'Reports' }]} />
            <AdminTitle sub="What visitors flagged with “Suggest a fix” on console and brand pages.">Reports</AdminTitle>
            <ReportsManager reports={reports} />
        </AdminPage>
    );
}
