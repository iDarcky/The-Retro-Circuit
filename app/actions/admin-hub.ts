'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '../../lib/supabase/server';

/* Admin actions that are not numbers: the hub's jump list, the "checked, next" queues and the
 * editors' pick lists. The numbers themselves come from admin-stats.ts. */

async function requireAdmin() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    return profile?.role === 'admin' ? { supabase, user } : null;
}

export interface HubLists {
    /** "Suggest a fix" reports nobody has answered yet. */
    newReports: number;
    brands: { name: string; slug: string }[];
}

export async function fetchHubLists(): Promise<HubLists> {
    const ctx = await requireAdmin();
    if (!ctx) return { newReports: 0, brands: [] };
    const [reports, brands] = await Promise.all([
        ctx.supabase.from('error_reports').select('id', { count: 'exact', head: true }).eq('status', 'new'),
        ctx.supabase.from('manufacturer').select('name, slug').order('name'),
    ]);
    return { newReports: reports.count ?? 0, brands: brands.data ?? [] };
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

/** Variant columns that are typed pick lists in the editor. */
const VARIANT_LIST_COLUMNS = [
    'display_type', 'second_screen_display_type', 'ram_type', 'storage_type', 'wifi_specs', 'bluetooth_specs',
    'cellular_connectivity', 'video_out', 'battery_type', 'body_material',
] as const;
export type VariantListColumn = typeof VARIANT_LIST_COLUMNS[number];

/**
 * What has already been typed into each pick-list column, most used first. The editor
 * merges these with its starter lists, so a new value typed once is offered from then on.
 */
export async function fetchVariantValueLists(): Promise<Partial<Record<VariantListColumn | 'cpu_core' | 'gpu_name', string[]>>> {
    const ctx = await requireAdmin();
    if (!ctx) return {};
    const { data, error } = await ctx.supabase.from('console_variants').select([...VARIANT_LIST_COLUMNS, 'gpu_name', 'cpu_clusters'].join(', '));
    if (error || !data) return {};
    const out: Partial<Record<VariantListColumn | 'cpu_core' | 'gpu_name', string[]>> = {};
    const tally = (values: unknown[]) => {
        const counts = new Map<string, number>();
        for (const raw of values) {
            const v = typeof raw === 'string' ? raw.trim() : '';
            if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
        }
        return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([v]) => v);
    };
    out.gpu_name = tally((data as any[]).map(r => r.gpu_name));
    out.cpu_core = tally((data as any[]).flatMap(r => (Array.isArray(r.cpu_clusters) ? r.cpu_clusters : []).map((c: any) => c?.core)));
    for (const col of VARIANT_LIST_COLUMNS) {
        const counts = new Map<string, number>();
        for (const row of data as any[]) {
            const v = typeof row[col] === 'string' ? row[col].trim() : '';
            if (v && v !== 'false' && v !== 'true') counts.set(v, (counts.get(v) ?? 0) + 1);
        }
        out[col] = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([v]) => v);
    }
    return out;
}

/* ---------- chip list (tier list, Dec 2026) ---------- */

export interface AdminChip {
    id: string;
    slug: string;
    name: string;
    maker: string | null;
    tier: string | null;
    cpu_score: number | null;
    gpu_score: number | null;
    tier_basis: string | null;
    aliases: string[];
}

/** Every chip, for the variant editor's chip picker. */
export async function fetchChipList(): Promise<AdminChip[]> {
    const ctx = await requireAdmin();
    if (!ctx) return [];
    const { data, error } = await ctx.supabase
        .from('chips')
        .select('id, slug, name, maker, tier, cpu_score, gpu_score, tier_basis, aliases')
        .order('name');
    return error || !data ? [] : (data as AdminChip[]);
}

/** Adds a chip that isn't on the list yet. It starts "not rated yet" (no tier); the tier
 * and scores are filled in later. Returns the existing row if the name is already taken. */
export async function addChip(name: string, maker: string | null): Promise<{ success: boolean; chip?: AdminChip; message?: string }> {
    const ctx = await requireAdmin();
    if (!ctx) return { success: false, message: 'Not signed in as admin' };
    const clean = name.trim();
    if (!clean) return { success: false, message: 'Empty chip name' };
    const slug = clean.toLowerCase().replace(/\+/g, ' plus ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const cols = 'id, slug, name, maker, tier, cpu_score, gpu_score, tier_basis, aliases';
    const { data: found } = await ctx.supabase.from('chips').select(cols).eq('slug', slug).maybeSingle();
    if (found) return { success: true, chip: found as AdminChip };
    const { data, error } = await ctx.supabase.from('chips')
        .insert([{ slug, name: clean, maker: maker || null, aliases: [clean] }])
        .select(cols).single();
    if (error || !data) return { success: false, message: error?.message ?? 'Insert failed' };
    return { success: true, chip: data as AdminChip };
}
