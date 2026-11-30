import { redirect } from 'next/navigation';
import { createClient } from '../../../lib/supabase/server';
import { fetchErrorReports } from '../../actions/error-reports';
import ReportsManager from '../../../components/admin/ReportsManager';

export const dynamic = 'force-dynamic';

export default async function ReportsPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin') redirect('/');

    const reports = await fetchErrorReports();

    return (
        <div className="w-full">
            <div className="max-w-5xl mx-auto px-6 pt-6 mb-6">
                <h1 className="text-2xl font-pixel text-white">Reports</h1>
                <p className="mt-2 font-mono text-xs text-gray-500">
                    What visitors flagged with &ldquo;Suggest a fix&rdquo; on console and brand pages.
                </p>
            </div>
            <ReportsManager reports={reports} />
        </div>
    );
}
