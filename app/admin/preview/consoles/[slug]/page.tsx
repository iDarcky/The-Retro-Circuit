
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { fetchConsoleBySlug } from '@/app/actions';
import ConsolePage from '@/components/console-v2/ConsolePage';
import { fetchSuccessor, fetchVaultConsoles } from '@/app/actions/consoles';
import { fetchConsoleImages } from '@/app/actions/images';
import { fetchCatalogueStats } from '@/app/actions/scoring';
import { similarTo } from '@/lib/consoles/similar';
import { playTodayFor } from '@/lib/consoles/play-today';
import { getConsoleImage } from '@/lib/utils';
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
    const [galleryImages, catalogueStats, allConsoles, successor] = await Promise.all([
        fetchConsoleImages((consoleData as any).id),
        fetchCatalogueStats(),
        fetchVaultConsoles(),
        (consoleData as any).release_status === 'discontinued'
            ? fetchSuccessor((consoleData as any).manufacturer_id, (consoleData as any).id)
            : Promise.resolve(null),
    ]);
    const coverVariant = consoleData.variants?.find((v) => v.is_default) ?? consoleData.variants?.[0];
    const cover = getConsoleImage({ console: consoleData, variant: coverVariant });
    const shots = galleryImages.length
        ? galleryImages.map((g: any) => ({ id: String(g.id), url: g.url, alt_text: g.alt_text ?? null }))
        : cover ? [{ id: 'cover', url: cover, alt_text: consoleData.name }] : [];

    return (
        <div className="relative">
            {/* Admin Preview Banner */}
            <div className="bg-yellow-500/90 text-black text-center font-mono font-bold text-xs py-2 sticky top-0 z-50">
                Admin preview: this is how the page will look when published
            </div>

            <ConsolePage
                console={consoleData}
                shots={shots}
                pixelFallback={galleryImages.length === 0 && !!cover}
                catalogueStats={catalogueStats}
                similar={similarTo(consoleData, allConsoles)}
                successor={successor}
                playToday={(consoleData as any).release_status === 'discontinued' ? playTodayFor(consoleData.slug, allConsoles) : null}
            />
        </div>
    );
}
