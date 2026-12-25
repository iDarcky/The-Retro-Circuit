import { redirect } from 'next/navigation';
import { createClient } from '../../../lib/supabase/server';
import { fetchManufacturers } from '../../../app/actions';
import { fetchCatalogueNumbers } from '../../actions/admin-stats';
import FabricatorClient, { type BrandRow } from '../../../components/admin/FabricatorClient';

export const metadata = { title: 'Brands | Admin' };

export default async function AdminFabricatorsPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin') redirect('/');

    const [manufacturers, all] = await Promise.all([fetchManufacturers(), fetchCatalogueNumbers()]);

    // A brand whose consoles are all drafts has no public page (fetchPublicManufacturers), so
    // live and total are counted apart.
    const sums = new Map<string, { total: number; live: number; visitors: number; clicks: number }>();
    for (const c of all?.consoles ?? []) {
        if (!c.brandId) continue;
        const s = sums.get(c.brandId) ?? { total: 0, live: 0, visitors: 0, clicks: 0 };
        s.total++;
        if (c.status === 'published') {
            const n = all!.numbers.bySlug[c.slug];
            s.live++; s.visitors += n?.v30 ?? 0; s.clicks += n?.clicks ?? 0;
        }
        sums.set(c.brandId, s);
    }
    const brands: BrandRow[] = manufacturers.map((m: any) => ({
        id: m.id, name: m.name, slug: m.slug, logo: m.image_url ?? null, country: m.country ?? null, checked: !!m.checked_at,
        missing: [...(m.image_url ? [] : ['Logo']), ...(String(m.description ?? '').trim() ? [] : ['Description']), ...(m.country ? [] : ['Country'])],
        ...(sums.get(m.id) ?? { total: 0, live: 0, visitors: 0, clicks: 0 }),
    }));

    return <FabricatorClient brands={brands} freshness={all?.numbers.freshness ?? null} />;
}
