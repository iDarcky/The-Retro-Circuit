'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '../../lib/supabase/server';
import { createAdminClient } from '../../lib/supabase/admin';
import { fetchGoatCounterWeek, type TrafficSummary } from '../../lib/admin/goatcounter';

/* The admin hub's three columns (to do, money, traffic) plus "pick up where you left
 * off". Each part fails on its own: a missing GoatCounter token or an empty click table
 * leaves that column empty instead of breaking the hub. */

export interface HubClicks {
    week: number;
    previousWeek: number;
    byShop: { host: string; count: number }[];
    topPages: { path: string; count: number }[];
}

export interface HubRecent {
    id: string;
    name: string;
    slug: string;
    status: string | null;
    updated_at: string | null;
    checked_at: string | null;
    image_url: string | null;
}

export interface HubExtras {
    uncheckedPublished: number;
    newReports: number;
    brands: number;
    clicks: HubClicks | null;
    traffic: TrafficSummary | null;
    recent: HubRecent[];
}

async function requireAdmin() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    return profile?.role === 'admin' ? { supabase, user } : null;
}

/** Shop names people recognise, from the host the click went to. */
function shopName(host: string): string {
    const h = host.toLowerCase();
    if (h === 'amazon' || h.includes('amazon.') || h === 'amzn.to') return 'Amazon';
    if (h.includes('aliexpress')) return 'AliExpress';
    return h.replace(/^www\./, '');
}

async function fetchClicks(): Promise<HubClicks | null> {
    // outbound_clicks is insert-only for the public and has no read policy, so the
    // count goes through the service client, and only after the admin check above.
    try {
        const admin = createAdminClient();
        const since = new Date(Date.now() - 14 * 24 * 3600 * 1000).toISOString();
        const { data, error } = await admin
            .from('outbound_clicks')
            .select('created_at, from_path, to_host, is_shop')
            .gte('created_at', since)
            .eq('is_shop', true)
            .limit(20000);
        if (error) throw error;
        const weekStart = Date.now() - 7 * 24 * 3600 * 1000;
        const thisWeek = (data || []).filter(r => new Date(r.created_at).getTime() >= weekStart);
        const shops = new Map<string, number>();
        const pages = new Map<string, number>();
        for (const r of thisWeek) {
            const s = shopName(r.to_host || '');
            shops.set(s, (shops.get(s) || 0) + 1);
            const p = r.from_path || '/';
            pages.set(p, (pages.get(p) || 0) + 1);
        }
        const sorted = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1]);
        return {
            week: thisWeek.length,
            previousWeek: (data || []).length - thisWeek.length,
            byShop: sorted(shops).map(([host, count]) => ({ host, count })),
            topPages: sorted(pages).slice(0, 5).map(([path, count]) => ({ path, count })),
        };
    } catch (e: any) {
        console.error('[hub] clicks:', e?.message ?? e);
        return null;
    }
}

export async function fetchHubExtras(): Promise<HubExtras> {
    const empty: HubExtras = { uncheckedPublished: 0, newReports: 0, brands: 0, clicks: null, traffic: null, recent: [] };
    const ctx = await requireAdmin();
    if (!ctx) return empty;
    const { supabase } = ctx;

    const [unchecked, reports, brands, recent, clicks, traffic] = await Promise.all([
        supabase.from('consoles').select('id', { count: 'exact', head: true }).eq('status', 'published').is('checked_at', null),
        supabase.from('error_reports').select('id', { count: 'exact', head: true }).eq('status', 'new'),
        supabase.from('manufacturer').select('id', { count: 'exact', head: true }),
        supabase.from('consoles').select('id, name, slug, status, updated_at, checked_at, image_url').order('updated_at', { ascending: false, nullsFirst: false }).limit(6),
        fetchClicks(),
        fetchGoatCounterWeek(),
    ]);

    return {
        uncheckedPublished: unchecked.count ?? 0,
        newReports: reports.count ?? 0,
        brands: brands.count ?? 0,
        clicks,
        traffic,
        recent: (recent.data || []) as HubRecent[],
    };
}

/**
 * Mark a console as checked and return the next published console nobody has checked
 * yet, alphabetically after this one (wrapping round), so checking can run as a queue.
 */
export async function markCheckedAndNext(consoleId: string): Promise<{ ok: boolean; nextSlug: string | null; message?: string }> {
    const ctx = await requireAdmin();
    if (!ctx) return { ok: false, nextSlug: null, message: 'Admins only.' };
    const { supabase, user } = ctx;

    const { data: current, error } = await supabase
        .from('consoles')
        .update({ checked_at: new Date().toISOString(), checked_by: user.id })
        .eq('id', consoleId)
        .select('name')
        .single();
    if (error) return { ok: false, nextSlug: null, message: error.message };

    const base = () => supabase.from('consoles').select('slug').eq('status', 'published').is('checked_at', null).order('name').limit(1);
    let { data: next } = await base().gt('name', current?.name ?? '');
    if (!next || next.length === 0) ({ data: next } = await base());

    revalidatePath('/admin');
    revalidatePath('/admin/consoles');
    return { ok: true, nextSlug: next?.[0]?.slug ?? null };
}

/** The same queue for brands: mark checked, return the next unchecked brand's slug. */
export async function markBrandCheckedAndNext(brandId: string): Promise<{ ok: boolean; nextSlug: string | null; message?: string }> {
    const ctx = await requireAdmin();
    if (!ctx) return { ok: false, nextSlug: null, message: 'Admins only.' };
    const { supabase, user } = ctx;

    const { data: current, error } = await supabase
        .from('manufacturer')
        .update({ checked_at: new Date().toISOString(), checked_by: user.id })
        .eq('id', brandId)
        .select('name')
        .single();
    if (error) return { ok: false, nextSlug: null, message: error.message };

    const base = () => supabase.from('manufacturer').select('slug').is('checked_at', null).order('name').limit(1);
    let { data: next } = await base().gt('name', current?.name ?? '');
    if (!next || next.length === 0) ({ data: next } = await base());

    revalidatePath('/admin');
    revalidatePath('/admin/fabricators');
    return { ok: true, nextSlug: next?.[0]?.slug ?? null };
}
