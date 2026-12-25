import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { fetchCatalogueNumbers } from '@/app/actions/admin-stats';
import BrandEditor from '@/components/admin/BrandEditor';

type Props = { params: Promise<{ slug: string }> };

export default async function AdminBrandEditPage(props: Props) {
    const { slug } = await props.params;
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin') redirect('/');

    const { data: brand } = await supabase.from('manufacturer').select('*').eq('slug', slug).maybeSingle();
    if (!brand) return notFound();

    const all = await fetchCatalogueNumbers();
    const consoles = (all?.consoles ?? []).filter(c => c.brandId === brand.id);
    const bySlug = Object.fromEntries(consoles.flatMap(c => (all?.numbers.bySlug[c.slug] ? [[c.slug, all.numbers.bySlug[c.slug]]] : [])));

    return <BrandEditor initialBrand={brand} consoles={consoles} numbers={all ? { ...all.numbers, bySlug } : null} />;
}
