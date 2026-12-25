
import { Suspense } from 'react';
import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { fetchConsoleBySlug, fetchManufacturers } from '@/app/actions';
import { fetchConsoleLinks } from '@/app/actions/commerce';
import { fetchConsoleSidebar } from '@/app/actions/admin-stats';
import AdminConsoleEditorClient from '@/components/admin/AdminConsoleEditorClient';

type Props = {
    params: Promise<{ slug: string }>;
};

export default async function AdminConsoleEditPage(props: Props) {
    const params = await props.params;
    const supabase = await createClient();

    // 1. Server-Side Auth Check
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        redirect('/login');
    }

    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin') {
        redirect('/');
    }

    // 2. Fetch Data Server-Side (Parallel)
    const [consoleRes, manufacturers] = await Promise.all([
        fetchConsoleBySlug(params.slug, true), // includeHidden=true
        fetchManufacturers()
    ]);

    if (!consoleRes.data) {
        return notFound();
    }

    // Keyed by console id, so they wait for the console; the three run side by side.
    const [links, { data: checkRow }, side] = await Promise.all([
        fetchConsoleLinks(consoleRes.data.id),
        supabase.from('consoles').select('checked_at').eq('id', consoleRes.data.id).single(),
        fetchConsoleSidebar(consoleRes.data.id, consoleRes.data.slug),
    ]);

    // 3. Render Client Editor
    return (
        <Suspense fallback={<div className="p-8 text-ds-body text-fg-muted">Loading editor…</div>}>
            <AdminConsoleEditorClient
                initialConsole={consoleRes.data}
                initialManufacturers={manufacturers}
                initialLinks={links}
                initialCheckedAt={(checkRow as any)?.checked_at ?? null}
                side={side}
            />
        </Suspense>
    );
}
