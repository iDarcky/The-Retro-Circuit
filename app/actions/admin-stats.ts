'use server';

/* Everything the admin dashboards show, behind one admin check. The hub, Insights, the lists and
 * the editors all read from here, so a console has the same numbers wherever you meet it.
 *
 * site_events, outbound_clicks and the traffic tables have no read policy for people, so they are
 * read with the service client, and only after the check. Each part fails on its own: a missing
 * table or key empties its boxes and leaves the rest of the page alone. */

import { revalidatePath } from 'next/cache';
import { createClient } from '../../lib/supabase/server';
import { createAdminClient } from '../../lib/supabase/admin';
import { shopName, buttonName, consoleResolver, NOT_ADMIN_PAGE, OTHER_LINK_PLACEMENTS, LINK_KIND } from '../../lib/admin/clicks';
import { hasGoatCounterToken } from '../../lib/admin/goatcounter';
import { syncTraffic, type SyncResult } from '../../lib/admin/traffic-sync';
import { COUNTING_SINCE, DETAIL_DAYS, addDays } from '../../lib/admin/ranges';
import { numbersFor, onGoogle } from '../../lib/admin/stats';
import type { AdminStats, CatalogueRow, Click, ConsoleFacts, Earning, GoogleReport, Numbers, ReadDay, SiteEvent, Traffic, VisitDay } from '../../lib/admin/stats';
import { writtenPages } from '../../lib/admin/written';
import { validAsin } from '../../lib/affiliate';
import { QUESTIONS } from '../../lib/finder/questions';

type Db = ReturnType<typeof createAdminClient>;

/** The service client, only for a signed-in admin. */
async function adminDb(): Promise<Db | null> {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    return profile?.role === 'admin' ? createAdminClient() : null;
}

const utcToday = () => new Date().toISOString().slice(0, 10);
const STALE_MS = 60 * 60 * 1000;

/** Rows past PostgREST's 1,000 a request, a page at a time. */
async function readAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: any }>, max = 50): Promise<T[]> {
    const out: T[] = [];
    for (let i = 0; i < max; i++) {
        const { data, error } = await page(i * 1000, i * 1000 + 999);
        if (error) throw error;
        out.push(...(data ?? []));
        if (!data || data.length < 1000) break;
    }
    return out;
}

async function safely<T>(what: string, run: () => Promise<T>, fallback: T): Promise<T> {
    try {
        return await run();
    } catch (e: any) {
        console.error(`[admin-stats] ${what}:`, e?.message ?? e);
        return fallback;
    }
}

async function readTraffic(db: Db, since: string): Promise<Traffic> {
    const [pages, days, sync] = await Promise.all([
        db.rpc('admin_traffic_pages', { p_since: since }),
        readAll<any>((a, b) => db.from('traffic_days').select('day, visits, refs').order('day').range(a, b)),
        db.from('traffic_sync').select('finished_at, error').eq('id', 1).maybeSingle(),
    ]);
    if (pages.error) throw pages.error;
    const at: string | null = sync.data?.finished_at ?? null;
    return {
        pages: (pages.data ?? []).map((p: any) => ({ path: p.path, title: p.title || p.path, total: Number(p.total) || 0, days: p.days ?? {} })),
        days: days.map(d => ({ day: d.day, visits: d.visits, refs: d.refs ?? [] })),
        syncedAt: at,
        stale: !at || Date.now() - Date.parse(at) > STALE_MS,
        hasKey: hasGoatCounterToken(),
        error: sync.data?.error ?? null,
    };
}

const CLICK_COLUMNS = 'created_at, from_path, to_host, to_path, placement, product, device, via, price_usd';

function toClick(r: any, consoleOf: Awaited<ReturnType<typeof consoleResolver>>): Click {
    const c = consoleOf(r);
    return {
        at: r.created_at, day: String(r.created_at).slice(0, 10), shop: shopName(r.to_host || ''),
        button: buttonName(r.placement), name: c.name, slug: c.slug, from: r.from_path || '/',
        device: r.device ?? null, via: r.via ?? null, price: r.price_usd == null ? null : Number(r.price_usd),
    };
}

/** Every buy click since counting began, newest first. */
async function readClicks(db: Db): Promise<Click[]> {
    const [rows, consoleOf] = await Promise.all([
        readAll<any>((a, b) => db.from('outbound_clicks').select(CLICK_COLUMNS).eq('is_shop', true).or(NOT_ADMIN_PAGE)
            .order('created_at', { ascending: false }).order('id', { ascending: false }).range(a, b)),
        consoleResolver(db),
    ]);
    return rows.map(r => toClick(r, consoleOf));
}

/** The newest Search Console report. */
async function readGoogle(db: Db): Promise<GoogleReport | null> {
    const { data, error } = await db.from('google_reports').select('from_day, to_day, made_on, data')
        .order('to_day', { ascending: false }).order('id', { ascending: false }).limit(1).maybeSingle();
    if (error) throw error;
    return data ? { ...(data.data as any), from: data.from_day, to: data.to_day, madeOn: data.made_on } : null;
}

/** The numbers every dashboard shares. */
export async function fetchStats(): Promise<AdminStats | null> {
    const db = await adminDb();
    if (!db) return null;
    const today = utcToday();
    const since = addDays(today, 1 - DETAIL_DAYS);
    const [traffic, clicks, visits, reading, earnings, google] = await Promise.all([
        safely<Traffic | null>('traffic', () => readTraffic(db, since), null),
        safely<Click[]>('clicks', () => readClicks(db), []),
        safely<VisitDay[]>('visits', async () => {
            const { data, error } = await db.rpc('admin_visits', { p_since: since });
            if (error) throw error;
            return (data ?? []) as VisitDay[];
        }, []),
        safely<ReadDay[]>('reading', async () => {
            const { data, error } = await db.rpc('admin_reading', { p_since: COUNTING_SINCE });
            if (error) throw error;
            return (data ?? []) as ReadDay[];
        }, []),
        safely<Earning[]>('earnings', async () => {
            const { data, error } = await db.from('earnings').select('month, shop, amount_usd').order('month', { ascending: false }).limit(48);
            if (error) throw error;
            return (data ?? []).map((e: any) => ({ month: String(e.month).slice(0, 7), shop: e.shop, amount: Number(e.amount_usd) }));
        }, []),
        safely('google', () => readGoogle(db), null),
    ]);
    return { today, traffic, clicks, visits, reading, earnings, google, written: writtenPages() };
}

// Paths that are only ever bots probing for other software, so the missing-page list stays useful.
const PROBE = /\.(php|asp|aspx|env|git|sql|bak|xml|txt|ini|cgi)(\?|$)|wp-|wordpress|xmlrpc|\/\.well-known|\/cgi-bin|phpmyadmin/i;

export interface InsightExtras {
    /** Searches, Finder answers, VS picks, missing pages and the awards page, last 90 days. */
    events: SiteEvent[];
    /** Official, archived, review and brand-site links: counted, but not buy clicks. */
    otherClicks: Click[];
    finderQuestions: string[];
}

/** The raw rows only the Insights tabs need. */
export async function fetchInsightExtras(): Promise<InsightExtras> {
    const empty: InsightExtras = { events: [], otherClicks: [], finderQuestions: QUESTIONS.map(q => q.question) };
    const db = await adminDb();
    if (!db) return empty;
    const since = addDays(utcToday(), 1 - DETAIL_DAYS) + 'T00:00:00Z';

    // Finder answer ids to the labels people saw.
    const labelOf = (step: number, id: string) => {
        const q = QUESTIONS[step - 1];
        return id.split(',').map(x => q?.options.find(o => o.id === x)?.label ?? x).join(', ');
    };
    const [events, otherClicks] = await Promise.all([
        safely<SiteEvent[]>('events', async () => {
            const rows = await readAll<any>((a, b) => db.from('site_events').select('created_at, name, props, device, tab')
                .gte('created_at', since).not('name', 'in', '(visit,read)').order('id').range(a, b));
            return rows
                .filter(r => !(r.name === 'not_found' && PROBE.test(String(r.props?.url ?? ''))))
                .map(r => {
                    const props = { ...(r.props ?? {}) };
                    if (r.name === 'finder_answer' && props.step && props.answer != null) props.label = labelOf(Number(props.step), String(props.answer));
                    return { day: String(r.created_at).slice(0, 10), name: r.name, props, device: r.device ?? null, tab: r.tab ?? null };
                });
        }, []),
        safely<Click[]>('other clicks', async () => {
            const [rows, consoleOf] = await Promise.all([
                readAll<any>((a, b) => db.from('outbound_clicks').select(CLICK_COLUMNS).eq('is_shop', false).in('placement', OTHER_LINK_PLACEMENTS)
                    .or(NOT_ADMIN_PAGE).gte('created_at', since).order('created_at', { ascending: false }).range(a, b)),
                consoleResolver(db),
            ]);
            return rows.map(r => {
                const c = toClick(r, consoleOf);
                // "Pocket Block (review)"; brand-page links have no console, so they name the site.
                const name = r.placement === 'brand_website' ? String(r.to_host || 'brand').replace(/^www\./, '') : c.name;
                return { ...c, slug: r.placement === 'brand_website' ? null : c.slug, name: `${name} (${LINK_KIND[r.placement] ?? 'link'})` };
            });
        }, []),
    ]);
    return { ...empty, events, otherClicks };
}

/**
 * Every console with what it has and lacks. Shop checks follow pickShops in lib/affiliate.ts:
 * Amazon = a valid ASIN on a variant or an approved amazon.* vendor link; AliExpress = an
 * approved aliexpress.* vendor link.
 */
const readCatalogue = (db: Db) => safely<CatalogueRow[] | null>('catalogue', async () => {
    const [consoles, links] = await Promise.all([
        readAll<any>((a, b) => db.from('consoles')
            .select('id, name, slug, status, updated_at, checked_at, image_url, release_status, not_on_amazon, not_on_aliexpress, manufacturer:manufacturer(id, name), variants:console_variants(image_url, price_launch_usd, amazon_asin, release_date)')
            .order('name').order('id').range(a, b)),
        readAll<any>((a, b) => db.from('console_links').select('console_id, url').eq('approved', true).eq('kind', 'vendor').order('id').range(a, b)),
    ]);
    const amazon = new Set<string>(), ali = new Set<string>();
    for (const l of links) {
        if (/amazon\./i.test(l.url ?? '')) amazon.add(l.console_id);
        if (/aliexpress\./i.test(l.url ?? '')) ali.add(l.console_id);
    }
    return consoles.map((c): CatalogueRow => {
        const variants: any[] = c.variants ?? [];
        const maker = Array.isArray(c.manufacturer) ? c.manufacturer[0] : c.manufacturer;
        const dates = variants.map(v => v.release_date).filter(Boolean).sort();
        return {
            id: c.id, name: c.name, slug: c.slug, brand: maker?.name ?? null, brandId: maker?.id ?? null,
            status: c.status ?? 'draft', release: c.release_status ?? 'released',
            image: c.image_url ?? variants.find(v => v.image_url)?.image_url ?? null,
            firstRelease: dates.length ? String(dates[0]).slice(0, 10) : null,
            updatedAt: c.updated_at ?? null, checkedAt: c.checked_at ?? null,
            hasPhoto: !!c.image_url || variants.some(v => v.image_url),
            hasVariant: variants.length > 0,
            hasPrice: variants.some(v => (v.price_launch_usd ?? 0) > 0),
            hasAmazon: variants.some(v => validAsin(v.amazon_asin)) || amazon.has(c.id),
            hasAliExpress: ali.has(c.id),
            notOnAmazon: !!c.not_on_amazon, notOnAliExpress: !!c.not_on_aliexpress,
        };
    });
}, null);

export async function fetchCatalogue(): Promise<CatalogueRow[] | null> {
    const db = await adminDb();
    return db ? readCatalogue(db) : null;
}

/** The consoles and brands lists: every console, and visitors and buy clicks for the live ones. */
export async function fetchCatalogueNumbers(): Promise<{ consoles: CatalogueRow[]; numbers: Numbers } | null> {
    const db = await adminDb();
    if (!db) return null;
    const today = utcToday();
    const [consoles, traffic, clicks] = await Promise.all([
        readCatalogue(db),
        safely<Traffic | null>('traffic', () => readTraffic(db, addDays(today, 1 - DETAIL_DAYS)), null),
        safely<Click[]>('clicks', () => readClicks(db), []),
    ]);
    return consoles && { consoles, numbers: numbersFor(consoles, { today, traffic, clicks }) };
}

/** What the console editor shows beside the fields. */
export async function fetchConsoleSidebar(id: string, slug: string): Promise<{ numbers: Numbers | null; facts: ConsoleFacts | null; google: { text: string; bad: boolean } }> {
    const db = await adminDb();
    const [all, facts, report] = await Promise.all([
        fetchCatalogueNumbers(), fetchConsoleFacts(id), db ? safely('google', () => readGoogle(db), null) : null,
    ]);
    const mine = all?.numbers.bySlug[slug];
    return { numbers: all && { ...all.numbers, bySlug: mine ? { [slug]: mine } : {} }, facts, google: onGoogle(report, slug) };
}

/** What one console has and lacks right now. The editor asks again after each save. */
export async function fetchConsoleFacts(id: string): Promise<ConsoleFacts | null> {
    const db = await adminDb();
    if (!db) return null;
    return safely<ConsoleFacts | null>('facts', async () => {
        const [{ data: c, error }, { data: links }] = await Promise.all([
            db.from('consoles').select('image_url, description, pros, cons, release_status, not_on_amazon, not_on_aliexpress, variants:console_variants(image_url, price_launch_usd, amazon_asin)').eq('id', id).single(),
            db.from('console_links').select('url').eq('console_id', id).eq('approved', true).eq('kind', 'vendor'),
        ]);
        if (error || !c) throw error ?? new Error('not found');
        const variants: any[] = (c as any).variants ?? [];
        const linked = variants.some(v => validAsin(v.amazon_asin)) || (links ?? []).some((l: any) => /amazon\.|aliexpress\./i.test(l.url ?? ''));
        return {
            photo: !!c.image_url || variants.some(v => v.image_url),
            variant: variants.length > 0,
            price: variants.some(v => (v.price_launch_usd ?? 0) > 0),
            link: linked ? 'yes' : c.release_status === 'discontinued' || (c.not_on_amazon && c.not_on_aliexpress) ? 'not needed' : 'no',
            description: !!String(c.description ?? '').trim(),
            prosCons: !!(c.pros?.length && c.cons?.length),
        };
    }, null);
}

/** Bring the copy of GoatCounter's numbers up to date. Called by the pages when it is an hour old. */
export async function refreshTraffic(): Promise<SyncResult> {
    const db = await adminDb();
    if (!db) return { ok: false, reason: 'failed', message: 'Admins only.' };
    return syncTraffic(db);
}

/** Set (or clear, with null) one month's earnings from one shop. */
export async function saveEarning(month: string, shop: Earning['shop'], amount: number | null): Promise<{ ok: boolean; error?: string }> {
    const db = await adminDb();
    if (!db) return { ok: false, error: 'Not allowed' };
    if (!/^\d{4}-\d{2}$/.test(month) || !['amazon', 'aliexpress'].includes(shop)) return { ok: false, error: 'Bad month or shop' };
    if (amount !== null && (!Number.isFinite(amount) || amount < 0 || amount > 1e7)) return { ok: false, error: 'Bad amount' };
    const key = { month: `${month}-01`, shop };
    const { error } = amount === null
        ? await db.from('earnings').delete().match(key)
        : await db.from('earnings').upsert({ ...key, amount_usd: Math.round(amount * 100) / 100, updated_at: new Date().toISOString() });
    if (error) return { ok: false, error: error.message };
    revalidatePath('/admin/insights');
    return { ok: true };
}
