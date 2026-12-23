
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { fetchConsoleBySlug } from '@/app/actions';
import ConsolePage from '@/components/console-v2/ConsolePage';
import { consolePageData } from '@/lib/consoles/page-data';
import { awardBadgesFor } from '@/lib/awards/badges';
import SwissButton from '@/components/console/swiss/SwissButton';
import Link from '../../../../../components/admin/shell/AdminLink';

// Strict Dynamic - No Caching for Admin Preview
export const dynamic = 'force-dynamic';

type Props = {
    params: Promise<{ slug: string }>
};

export default async function AdminConsolePreviewPage(props: Props) {
    const params = await props.params;
    const slug = decodeURIComponent(params.slug);
    const supabase = await createClient();

    // 1. Strict Admin Auth Guard
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        redirect('/login');
    }

    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin') {
        redirect('/');
    }

    // 2. Fetch Data (Including Hidden Drafts)
    // We pass 'true' to includeHidden
    const { data: consoleData, error } = await fetchConsoleBySlug(slug, true);

    if (!consoleData) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[50vh] p-4 text-center">
                <h2 className="font-pixel text-accent text-2xl mb-4">PREVIEW ERROR</h2>
                <p className="font-mono text-gray-400 mb-8">DRAFT NOT FOUND OR DATABASE ERROR.</p>
                {error && <div className="text-red-500 font-mono text-xs mb-4">{error.message}</div>}
                <Link href="/admin/consoles">
                    <SwissButton variant="secondary">BACK TO ADMIN</SwissButton>
                </Link>
            </div>
        );
    }

    // Same data and component as the public page (app/consoles/[slug]/page.tsx), so the
    // preview shows exactly what visitors will see once the console is published.
    const pageData = await consolePageData(consoleData);

    return (
        // --bar-top keeps the page's own bar below this banner.
        <div className="relative" style={{ ['--bar-top' as string]: '32px' }}>
            {/* Admin Preview Banner */}
            <div className="bg-yellow-500/90 text-black text-center font-mono font-bold text-xs h-8 leading-8 sticky top-0 z-50">
                Admin preview: this is how the page will look when published
            </div>

            <ConsolePage console={consoleData} {...pageData} awards={awardBadgesFor(consoleData.slug)} />
        </div>
    );
}
