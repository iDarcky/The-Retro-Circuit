
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '../../lib/supabase/server';
import AdminHubClient from '../../components/admin/AdminHubClient';
import { fetchAdminDashboard } from '../actions/dashboard';
import { fetchHubExtras } from '../actions/admin-hub';

export default async function AdminPage() {
    const supabase = await createClient();

    // 1. Server-Side Auth Check
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect('/login');
    }

    // 2. Server-Side Admin Role Check
    const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

    const isAdmin = profile?.role === 'admin';

    if (!isAdmin) {
        redirect('/'); // Or render an Access Denied component
    }

    // 3. Gap counts, clicks, traffic and the jump list for the hub
    const [dashboard, extras, consoleList, brandList] = await Promise.all([
        fetchAdminDashboard(),
        fetchHubExtras(),
        supabase.from('consoles').select('name, slug, status').order('name'),
        supabase.from('manufacturer').select('name, slug').order('name'),
    ]);
    const jump = [
        ...(consoleList.data || []).map((c: any) => ({ kind: 'console' as const, name: c.name, slug: c.slug, status: c.status })),
        ...(brandList.data || []).map((b: any) => ({ kind: 'brand' as const, name: b.name, slug: b.slug })),
    ];

    // 4. Render Hub
    return (
        <Suspense fallback={
            <div className="p-8 text-ds-label text-fg-muted">Loading…</div>
        }>
            <AdminHubClient data={dashboard} extras={extras} jump={jump} />
        </Suspense>
    );
}
