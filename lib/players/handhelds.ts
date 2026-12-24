import { supabaseAnon } from '../supabase/anon';
import { photoMeta } from '../images/photo-meta';
import { unwrapRelation } from '../normalize';
import type { Handheld } from './types';

/** Published handhelds with their first photo (the pixel cover when there is none). All of them,
 *  or only `ids`. Reads every photo once, so only call it from something static. */
export async function fetchHandhelds(ids?: string[]): Promise<Handheld[]> {
    if (ids && ids.length === 0) return [];
    let query = supabaseAnon
        .from('consoles')
        .select('id, slug, name, image_url, manufacturer:manufacturer(name), photos:console_images(url, sort_order)')
        .eq('status', 'published')
        .order('name');
    if (ids) query = query.in('id', ids);
    const { data, error } = await query;
    if (error) throw new Error(`handhelds: ${error.message}`);

    return Promise.all(((data ?? []) as any[]).map(async (c): Promise<Handheld> => {
        const brand: string = unwrapRelation<any>(c.manufacturer)?.name ?? '';
        const starts = !!brand && c.name.toLowerCase().startsWith(`${brand.toLowerCase()} `);
        const url = [...(c.photos ?? [])].sort((a, b) => a.sort_order - b.sort_order)[0]?.url ?? c.image_url ?? null;
        return {
            id: c.id,
            slug: c.slug,
            name: brand && !starts ? `${brand} ${c.name}` : c.name,
            short: starts ? c.name.slice(brand.length + 1) : c.name,
            photo: url ? { url, meta: await photoMeta(url) } : null,
        };
    }));
}
