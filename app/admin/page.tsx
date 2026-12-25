import { redirect } from 'next/navigation';
import { createClient } from '../../lib/supabase/server';
import AdminHubClient from '../../components/admin/AdminHubClient';
import { AdminPage } from '../../components/admin/shell/ui';
import { fetchCatalogue, fetchStats } from '../actions/admin-stats';
import { fetchHubLists } from '../actions/admin-hub';

const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : undefined);

export default async function HubPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const q = await searchParams;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin') redirect('/');

    const [stats, consoles, lists] = await Promise.all([fetchStats(), fetchCatalogue(), fetchHubLists()]);
    if (!stats) {
        return <AdminPage><p className="border border-line bg-surface-card p-5 text-ds-label font-normal text-fg-muted">Couldn’t read the numbers right now.</p></AdminPage>;
    }
    const date = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Bucharest' });
    return (
        <AdminHubClient stats={stats} consoles={consoles ?? []} lists={lists} date={date}
            start={{ range: one(q.range), from: one(q.from), to: one(q.to), day: one(q.day) }} />
    );
}
