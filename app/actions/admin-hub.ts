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
    /** The last 30 days, oldest first, every day present. */
    daily: { day: string; byShop: Record<string, number> }[];
    /** Last 30 days, most clicked first. */
    byConsole: { name: string; slug: string | null; total: number; byShop: Record<string, number> }[];
    byButton: { button: string; count: number }[];
    monthTotal: number;
    /** Every click of the last 30 days, newest first, so one day can be looked at on its own. */
    list: HubClick[];
}

export interface HubClick {
    at: string;
    /** UTC day, the same bucket the daily chart uses. */
    day: string;
    shop: string;
    name: string;
    slug: string | null;
    button: string;
    from: string;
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

/** Button names people recognise, from data-placement. */
const BUTTONS: Record<string, string> = {
    console_buy: 'Console page, buy button',
    console_sticky: 'Console page, sticky bar',
    console_also_at: 'Console page, "also at"',
    console_detail: 'Console page (old)',
    console_links: 'Console page, links',
    finder_winner: 'Finder, top pick',
    finder_alternative: 'Finder, alternatives',
    best_of: 'Buying guides',
    arena_a: 'VS, left',
    arena_b: 'VS, right',
    article: 'Articles',
};

async function fetchClicks(): Promise<HubClicks | null> {
    // outbound_clicks is insert-only for the public and has no read policy, so the
    // count goes through the service client, and only after the admin check above.
    try {
        const admin = createAdminClient();
        const DAY = 24 * 3600 * 1000;
        const since = new Date(Date.now() - 30 * DAY).toISOString();
        const [{ data, error }, consoles, asins] = await Promise.all([
            admin.from('outbound_clicks')
                .select('created_at, from_path, to_host, to_path, placement, product')
                .gte('created_at', since).eq('is_shop', true).limit(50000),
            admin.from('consoles').select('name, slug'),
            admin.from('console_variants').select('amazon_asin, consoles(name, slug)').not('amazon_asin', 'is', null),
        ]);
        if (error) throw error;
        const rows = data || [];

        // Which console a click was for: the button says so (newer clicks), or the page
        // was that console's page, or the link was that console's Amazon listing.
        const bySlug = new Map((consoles.data || []).map((c: any) => [c.slug, c]));
        const byName = new Map((consoles.data || []).map((c: any) => [c.name.toLowerCase(), c]));
        const byAsin = new Map((asins.data || []).map((v: any) => {
            const c = Array.isArray(v.consoles) ? v.consoles[0] : v.consoles;
            return [String(v.amazon_asin).toUpperCase(), c];
        }));
        const consoleOf = (r: any): { name: string; slug: string | null } => {
            if (r.product) { const c: any = byName.get(String(r.product).toLowerCase()); return { name: c?.name ?? r.product, slug: c?.slug ?? null }; }
            const m = /^\/consoles\/([^/]+)/.exec(r.from_path || '');
            if (m && bySlug.has(m[1])) { const c: any = bySlug.get(m[1]); return { name: c.name, slug: c.slug }; }
            const a = /\/dp\/([A-Z0-9]{10})/i.exec(r.to_path || '');
            if (a && byAsin.has(a[1].toUpperCase())) { const c: any = byAsin.get(a[1].toUpperCase()); return { name: c.name, slug: c.slug }; }
            return { name: 'Unknown (older click)', slug: null };
        };

        const weekStart = Date.now() - 7 * DAY;
        const prevStart = Date.now() - 14 * DAY;
        const shops = new Map<string, number>();
        const pages = new Map<string, number>();
        const buttons = new Map<string, number>();
        const perConsole = new Map<string, { name: string; slug: string | null; total: number; byShop: Record<string, number> }>();
        const days = new Map<string, Record<string, number>>();
        for (let i = 29; i >= 0; i--) days.set(new Date(Date.now() - i * DAY).toISOString().slice(0, 10), {});
        let week = 0, previousWeek = 0;
        const list: HubClick[] = [];

        for (const r of rows) {
            const t = new Date(r.created_at).getTime();
            const shop = shopName(r.to_host || '');
            if (t >= weekStart) {
                week++;
                shops.set(shop, (shops.get(shop) || 0) + 1);
                pages.set(r.from_path || '/', (pages.get(r.from_path || '/') || 0) + 1);
            } else if (t >= prevStart) previousWeek++;

            const day = days.get(r.created_at.slice(0, 10));
            if (day) day[shop] = (day[shop] || 0) + 1;

            const b = r.placement ? (BUTTONS[r.placement] ?? r.placement) : 'Not named (older click)';
            buttons.set(b, (buttons.get(b) || 0) + 1);

            const c = consoleOf(r);
            const key = c.slug ?? c.name;
            const e = perConsole.get(key) ?? { ...c, total: 0, byShop: {} };
            e.total++; e.byShop[shop] = (e.byShop[shop] || 0) + 1;
            perConsole.set(key, e);

            list.push({ at: r.created_at, day: r.created_at.slice(0, 10), shop, name: c.name, slug: c.slug, button: b, from: r.from_path || '/' });
        }
        list.sort((a, b) => (a.at < b.at ? 1 : -1));
        const sorted = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1]);
        return {
            week,
            previousWeek,
            byShop: sorted(shops).map(([host, count]) => ({ host, count })),
            topPages: sorted(pages).slice(0, 5).map(([path, count]) => ({ path, count })),
            daily: [...days.entries()].map(([day, byShop]) => ({ day, byShop })),
            byConsole: [...perConsole.values()].sort((a, b) => b.total - a.total),
            byButton: sorted(buttons).map(([button, count]) => ({ button, count })),
            monthTotal: rows.length,
            list,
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

/** Buy clicks for the Buy clicks page, behind the same admin check as the hub. */
export async function fetchBuyClicks(): Promise<HubClicks | null> {
    const ctx = await requireAdmin();
    if (!ctx) return null;
    return fetchClicks();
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

export interface ConsoleReportRow {
    id: string;
    name: string;
    slug: string;
    brand: string | null;
    status: string;
    checked: boolean;
    /** What still keeps a published console from counting as done. */
    missing: string[];
    views: number;
    fromSearch: number;
}
export interface ConsoleReport {
    rows: ConsoleReportRow[];
    done: number;
    notDone: number;
    drafts: number;
    days: number;
}

const SEARCH_HOST = /(google|bing|duckduckgo|yahoo|ecosia|brave|yandex|startpage|qwant)\./i;

/**
 * Per-console report for /admin/report: visits in the last 30 days (the site's own
 * page_views counter, so it works without GoatCounter) and whether each console is done.
 * Done = published, checked by hand, a photo, a price and a buy path (ASIN or approved
 * shop link). page_views is mostly bot-like direct traffic, so search visits are shown
 * on their own.
 */
export async function fetchConsoleReport(days = 30): Promise<ConsoleReport | null> {
    const ctx = await requireAdmin();
    if (!ctx) return null;
    const admin = createAdminClient();
    const since = new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();

    const views = new Map<string, { all: number; search: number }>();
    for (let page = 0; page < 200; page++) {
        const { data, error } = await admin.from('page_views')
            .select('path, referrer_host')
            .gte('created_at', since).like('path', '/consoles/%')
            .order('id', { ascending: true })
            .range(page * 1000, page * 1000 + 999);
        if (error || !data) break;
        for (const r of data) {
            const slug = r.path.split('/')[2]?.split(/[?#]/)[0];
            if (!slug) continue;
            const v = views.get(slug) ?? { all: 0, search: 0 };
            v.all += 1;
            if (r.referrer_host && SEARCH_HOST.test(r.referrer_host)) v.search += 1;
            views.set(slug, v);
        }
        if (data.length < 1000) break;
    }

    const [{ data: consoles }, { data: links }] = await Promise.all([
        admin.from('consoles').select('id, name, slug, status, checked_at, image_url, release_status, manufacturer:manufacturer(name), variants:console_variants(image_url, price_launch_usd, amazon_asin)'),
        admin.from('console_links').select('console_id').eq('approved', true),
    ]);
    const approved = new Set((links ?? []).map((l: any) => l.console_id));

    let done = 0, notDone = 0, drafts = 0;
    const rows: ConsoleReportRow[] = [];
    for (const c of (consoles ?? []) as any[]) {
        if (c.status === 'archived') continue;
        const variants: any[] = c.variants ?? [];
        const missing: string[] = [];
        if (c.status !== 'published') missing.push('Not published');
        if (!c.checked_at) missing.push('Not checked');
        if (!c.image_url && !variants.some(v => v.image_url)) missing.push('Photo');
        if (!variants.some(v => (v.price_launch_usd ?? 0) > 0)) missing.push('Price');
        if (c.release_status !== 'discontinued' && !variants.some(v => v.amazon_asin) && !approved.has(c.id)) missing.push('Buy link');
        if (c.status === 'published') (missing.length === 0 ? done++ : notDone++);
        else drafts++;
        const v = views.get(c.slug) ?? { all: 0, search: 0 };
        const brand = Array.isArray(c.manufacturer) ? c.manufacturer[0]?.name : c.manufacturer?.name;
        rows.push({ id: c.id, name: c.name, slug: c.slug, brand: brand ?? null, status: c.status, checked: !!c.checked_at, missing, views: v.all, fromSearch: v.search });
    }
    rows.sort((a, b) => b.views - a.views || a.name.localeCompare(b.name));
    return { rows, done, notDone, drafts, days };
}
