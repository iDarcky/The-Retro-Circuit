import { redirect } from 'next/navigation';
import { createClient } from '../../../lib/supabase/server';
import { fetchManufacturers } from '../../../app/actions';
import { fetchCatalogueNumbers } from '../../actions/admin-stats';
import ConsoleIndexClient from '../../../components/admin/ConsoleIndexClient';

export const metadata = { title: 'Consoles | Admin' };

export default async function AdminConsolesPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin') redirect('/');

    const [all, manufacturers] = await Promise.all([fetchCatalogueNumbers(), fetchManufacturers()]);
    if (!all) return <div className="p-8 text-ds-body text-status-error">Couldn’t load the consoles right now.</div>;

    return <ConsoleIndexClient consoles={all.consoles} numbers={all.numbers} manufacturers={manufacturers} />;
}
