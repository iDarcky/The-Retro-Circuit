import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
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

    const { data: consoles } = await supabase
        .from('consoles')
        .select('id, name, slug, status, checked_at, image_url')
        .eq('manufacturer_id', brand.id)
        .order('name');

    return <BrandEditor initialBrand={brand} consoles={consoles || []} />;
}
