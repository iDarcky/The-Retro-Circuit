'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '../../lib/supabase/server';
import { createAdminClient } from '../../lib/supabase/admin';
import { QUESTIONS } from '../../lib/finder/questions';
import { shopName, buttonName, consoleResolver, NOT_ADMIN_PAGE, OTHER_LINK_PLACEMENTS, LINK_KIND } from '../../lib/admin/clicks';
import { fetchGoatCounterInsights, type VisitorData } from '../../lib/admin/goatcounter';

/* The Insights page (/admin/insights): buy clicks, what people look for, visitors and
 * earnings in one place (owner, 2026-12-07). The server sends 60 days of raw rows and the
 * page does the counting, so picking a day or switching 7/30 days needs no round trip.
 * site_events and outbound_clicks are insert-only for the public, so they are read with
 * the service client after the admin check. */

export interface InsightClick {
    at: string; day: string; shop: string; button: string; name: string; slug: string | null;
    from: string; device: string | null; via: string | null; price: number | null;
}
export interface InsightEvent { day: string; name: string; props: Record<string, any>; device: string | null; /** Random per-tab id: ties one visit together. */ tab?: string | null }
export interface Earning { month: string; shop: 'amazon' | 'aliexpress'; amount: number }

export interface InsightsData {
    days: string[];
    clicks: InsightClick[];
    /** Clicks on a console's official page links (not buy clicks). */
    officialClicks: InsightClick[];
    events: InsightEvent[];
    finderQuestions: string[];
    visitors: VisitorData | null;
    hasVisitorToken: boolean;
    earnings: Earning[];
}

const DAY = 86400000;
const SPAN = 60;

async function isAdmin(): Promise<boolean> {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    return profile?.role === 'admin';
}

// Paths that are only ever bots probing for other software, so the 404 list stays useful.
const PROBE = /\.(php|asp|aspx|env|git|sql|bak|xml|txt|ini|cgi)(\?|$)|wp-|wordpress|xmlrpc|\/\.well-known|\/cgi-bin|phpmyadmin/i;

export async function fetchInsightsData(): Promise<InsightsData | null> {
    if (!(await isAdmin())) return null;
    const admin = createAdminClient();

    const today = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00Z').getTime();
    const days = Array.from({ length: SPAN }, (_, i) => new Date(today - (SPAN - 1 - i) * DAY).toISOString().slice(0, 10));
    const since = days[0] + 'T00:00:00Z';

    const readEvents = async () => {
        const rows: any[] = [];
        for (let page = 0; page < 50; page++) {
            const { data, error } = await admin.from('site_events')
                .select('created_at, name, props, device, tab')
                .gte('created_at', since)
                .order('id', { ascending: true })
                .range(page * 1000, page * 1000 + 999);
            if (error) throw error;
            rows.push(...(data ?? []));
            if (!data || data.length < 1000) break;
        }
        return rows;
    };

    try {
        const [events, clicks, official, consoleOf, visitors, earnings] = await Promise.all([
            readEvents(),
            admin.from('outbound_clicks')
                .select('created_at, from_path, to_host, to_path, placement, product, device, via, price_usd')
                .gte('created_at', since).eq('is_shop', true).or(NOT_ADMIN_PAGE).order('created_at', { ascending: false }).limit(50000),
            admin.from('outbound_clicks')
                .select('created_at, from_path, to_host, to_path, placement, product, device, via, price_usd')
                .gte('created_at', since).eq('is_shop', false).in('placement', OTHER_LINK_PLACEMENTS).or(NOT_ADMIN_PAGE)
                .order('created_at', { ascending: false }).limit(10000),
            consoleResolver(admin),
            fetchGoatCounterInsights(),
            admin.from('earnings').select('month, shop, amount_usd').order('month', { ascending: false }).limit(48),
        ]);
        if (clicks.error) throw clicks.error;
        if (official.error) throw official.error;

        // Finder answer ids to the labels people saw.
        const labelOf = (step: number, id: string) => {
            const q = QUESTIONS[step - 1];
            return id.split(',').map((x) => q?.options.find((o) => o.id === x)?.label ?? x).join(', ');
        };

        return {
            days,
            clicks: (clicks.data ?? []).map((r: any) => {
                const c = consoleOf(r);
                return {
                    at: r.created_at, day: String(r.created_at).slice(0, 10), shop: shopName(r.to_host || ''),
                    button: buttonName(r.placement), name: c.name, slug: c.slug, from: r.from_path || '',
                    device: r.device ?? null, via: r.via ?? null, price: r.price_usd == null ? null : Number(r.price_usd),
                };
            }),
            officialClicks: (official.data ?? []).map((r: any) => {
                // "Pocket Block (review)"; brand-page links have no console, so they name the site.
                const c = r.placement === 'brand_website'
                    ? { name: String(r.to_host || 'brand').replace(/^www\./, ''), slug: null }
                    : consoleOf(r);
                return {
                    at: r.created_at, day: String(r.created_at).slice(0, 10), shop: shopName(r.to_host || ''),
                    button: buttonName(r.placement), name: `${c.name} (${LINK_KIND[r.placement] ?? 'link'})`, slug: c.slug, from: r.from_path || '',
                    device: r.device ?? null, via: r.via ?? null, price: null,
                };
            }),
            events: events
                .filter((r) => !(r.name === 'not_found' && PROBE.test(String(r.props?.url ?? ''))))
                .map((r) => {
                    const props = { ...(r.props ?? {}) };
                    if (r.name === 'finder_answer' && props.step && props.answer != null) props.label = labelOf(Number(props.step), String(props.answer));
                    return { day: String(r.created_at).slice(0, 10), name: r.name, props, device: r.device ?? null, tab: r.tab ?? null };
                }),
            finderQuestions: QUESTIONS.map((q) => q.question),
            visitors,
            hasVisitorToken: !!process.env.GOATCOUNTER_API_TOKEN,
            earnings: (earnings.data ?? []).map((e: any) => ({ month: String(e.month).slice(0, 7), shop: e.shop, amount: Number(e.amount_usd) })),
        };
    } catch (e: any) {
        console.error('[insights]', e?.message ?? e);
        return null;
    }
}

/** Save (or clear, with null) one month's earnings for one shop. month is YYYY-MM. */
export async function saveEarning(month: string, shop: 'amazon' | 'aliexpress', amount: number | null): Promise<{ ok: boolean; error?: string }> {
    if (!(await isAdmin())) return { ok: false, error: 'Not allowed' };
    if (!/^\d{4}-\d{2}$/.test(month) || !['amazon', 'aliexpress'].includes(shop)) return { ok: false, error: 'Bad month or shop' };
    if (amount !== null && (!Number.isFinite(amount) || amount < 0 || amount > 1e7)) return { ok: false, error: 'Bad amount' };
    const admin = createAdminClient();
    const key = { month: `${month}-01`, shop };
    const { error } = amount === null
        ? await admin.from('earnings').delete().match(key)
        : await admin.from('earnings').upsert({ ...key, amount_usd: Math.round(amount * 100) / 100, updated_at: new Date().toISOString() });
    if (error) return { ok: false, error: error.message };
    revalidatePath('/admin/insights');
    return { ok: true };
}
