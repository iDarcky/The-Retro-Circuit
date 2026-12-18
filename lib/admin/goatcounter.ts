/**
 * Visitor numbers for the admin hub, from GoatCounter's API.
 *
 * Needs GOATCOUNTER_API_TOKEN (GoatCounter → Settings → API, read access is enough).
 * Without it the hub says so and shows nothing. Answers are cached for an hour by the
 * fetch cache, so opening the hub many times costs one API call an hour.
 *
 * Visits from Romania are the owner's own testing (2026-11-28) and are taken out of the
 * total.
 */

const SITE = process.env.GOATCOUNTER_SITE || 'https://theretrocircuit.goatcounter.com';
const EXCLUDE_COUNTRY = 'RO';

export interface TrafficSummary {
    week: number;
    previousWeek: number;
    daily: { day: string; count: number }[];
    topPages: { path: string; count: number }[];
    excluded: number;
}

const day = (d: Date) => d.toISOString().slice(0, 10);

/*
 * GoatCounter allows 4 API requests a second (owner's key hit 429s when the Insights page
 * fired 14 at once, 2026-12-08). So calls go out one at a time, 300 ms apart, a 429 waits
 * for the reset and tries once more, and answers are kept in memory for 15 minutes on top
 * of the fetch cache (force-dynamic admin pages skip the fetch cache).
 */
const GAP_MS = 300;
const MEMO_MS = 15 * 60 * 1000;
const memo = new Map<string, { at: number; body: any }>();
let queue: Promise<unknown> = Promise.resolve();
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

async function request(path: string, token: string, retry = true): Promise<any> {
    const res = await fetch(`${SITE}/api/v0${path}`, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        next: { revalidate: 3600 },
    });
    if (res.status === 429 && retry) {
        const reset = Number(res.headers.get('X-Rate-Limit-Reset')) || 1;
        await sleep(Math.min(5, reset) * 1000 + 100);
        return request(path, token, false);
    }
    if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`GoatCounter ${res.status} on ${path.split('?')[0]}: ${text.slice(0, 200)}`);
    }
    return res.json();
}

/** One API call, queued behind the others. Throws on failure. */
function gcStrict(path: string, token: string): Promise<any> {
    const hit = memo.get(path);
    if (hit && Date.now() - hit.at < MEMO_MS) return Promise.resolve(hit.body);
    const run = queue.then(async () => {
        const body = await request(path, token);
        memo.set(path, { at: Date.now(), body });
        await sleep(GAP_MS);
        return body;
    });
    queue = run.catch(() => sleep(GAP_MS));
    return run;
}

/** Same, but a failed call is logged and comes back as null, so one bad answer doesn't blank the page. */
async function gc(path: string, token: string): Promise<any> {
    try {
        return await gcStrict(path, token);
    } catch (e: any) {
        console.error('[goatcounter]', e?.message ?? e);
        return null;
    }
}

export async function fetchGoatCounterWeek(): Promise<TrafficSummary | null> {
    const token = process.env.GOATCOUNTER_API_TOKEN;
    if (!token) return null;
    try {
        const now = new Date();
        const start = new Date(now.getTime() - 7 * 86400000);
        const prevStart = new Date(now.getTime() - 14 * 86400000);
        const range = (a: Date, b: Date) => `start=${day(a)}&end=${day(b)}`;

        const [total, prev, hits, locations, prevLocations] = await Promise.all([
            gcStrict(`/stats/total?${range(start, now)}`, token),
            gcStrict(`/stats/total?${range(prevStart, start)}`, token),
            gc(`/stats/hits?${range(start, now)}&limit=5`, token),
            gc(`/stats/locations?${range(start, now)}&limit=50`, token),
            gc(`/stats/locations?${range(prevStart, start)}&limit=50`, token),
        ]);

        const own = (loc: any) => (loc?.stats || []).find((l: any) => l.id === EXCLUDE_COUNTRY)?.count ?? 0;
        const excluded = own(locations);
        return {
            week: Math.max(0, (total?.total ?? 0) - excluded),
            previousWeek: Math.max(0, (prev?.total ?? 0) - own(prevLocations)),
            daily: (total?.stats || []).map((s: any) => ({ day: s.day, count: s.daily ?? 0 })),
            topPages: (hits?.hits || []).map((h: any) => ({ path: h.path, count: h.count ?? 0 })),
            excluded,
        };
    } catch (e: any) {
        console.error('[hub] goatcounter:', e?.message ?? e);
        return null;
    }
}

/** One period (last 7 or 30 days) with the period before it, for the Insights page. */
export interface VisitorPeriod {
    total: number;
    previous: number;
    refs: { name: string; count: number }[];
    phone: number;
    desktop: number;
    /** Views per article and buying guide in this period, most viewed first. */
    articles: ArticleViews[];
}

/** One written page: an article (/news/...), a buying guide (/best/...) or an awards page (/awards/2026). */
export interface ArticleViews { path: string; title: string; count: number }

/** Articles, guides and the yearly awards are the pages people write by hand; everything else is catalogue. */
const ARTICLE_PATH = /^\/(news|best|awards)\/[^/?#]+\/?$/;
const articlesOf = (hits: any): ArticleViews[] =>
    (hits?.hits || [])
        .filter((h: any) => ARTICLE_PATH.test(h.path || ''))
        .map((h: any) => ({
            path: h.path,
            // GoatCounter keeps the page title; drop the " | The Retro Circuit" style suffix.
            title: String(h.title || h.path).replace(/\s*[|·–-]\s*The Retro Circuit\s*$/i, '').trim() || h.path,
            count: h.count ?? 0,
        }))
        .sort((a: ArticleViews, b: ArticleViews) => b.count - a.count);

export interface VisitorData {
    /** Visitors per UTC day, oldest first, Romania taken out in proportion (see below). */
    daily: { day: string; count: number }[];
    periods: Record<'7' | '30', VisitorPeriod>;
    /** Article views since GoatCounter started counting (22 Nov 2026). */
    articlesAllTime: ArticleViews[];
}

const COUNTING_SINCE = '2026-11-22';

/**
 * 60 days of visitor numbers for /admin/insights. GoatCounter can only split by country
 * over a range, not per day, so each day's count is scaled by the share of visits in the
 * last 60 days that did not come from Romania. Period totals take Romania out exactly.
 */
export async function fetchGoatCounterInsights(): Promise<VisitorData | null> {
    const token = process.env.GOATCOUNTER_API_TOKEN;
    if (!token) return null;
    try {
        const now = new Date();
        const ago = (n: number) => new Date(now.getTime() - n * 86400000);
        const range = (a: Date, b: Date) => `start=${day(a)}&end=${day(b)}`;
        const own = (loc: any) => (loc?.stats || []).find((l: any) => l.id === EXCLUDE_COUNTRY)?.count ?? 0;

        const [total60, loc60, ...rest] = await Promise.all([
            gcStrict(`/stats/total?${range(ago(59), now)}`, token),
            gc(`/stats/locations?${range(ago(59), now)}&limit=100`, token),
            ...[7, 30].flatMap(n => [
                gc(`/stats/total?${range(ago(n - 1), now)}`, token),
                gc(`/stats/locations?${range(ago(n - 1), now)}&limit=100`, token),
                gc(`/stats/total?${range(ago(2 * n - 1), ago(n))}`, token),
                gc(`/stats/locations?${range(ago(2 * n - 1), ago(n))}&limit=100`, token),
                gc(`/stats/toprefs?${range(ago(n - 1), now)}&limit=10`, token),
                gc(`/stats/sizes?${range(ago(n - 1), now)}&limit=20`, token),
                gc(`/stats/hits?${range(ago(n - 1), now)}&limit=200`, token),
            ]),
            gc(`/stats/hits?start=${COUNTING_SINCE}&end=${day(now)}&limit=200`, token),
        ]);
        const allTimeHits = rest.pop();

        const all60 = total60?.total ?? 0;
        const share = all60 ? Math.max(0, all60 - own(loc60)) / all60 : 1;
        const daily = (total60?.stats || []).map((s: any) => ({ day: s.day, count: Math.round((s.daily ?? 0) * share) }));

        const period = (i: number): VisitorPeriod => {
            const [tot, loc, prevTot, prevLoc, refs, sizes, hits] = rest.slice(i * 7, i * 7 + 7);
            let phone = 0, desktop = 0;
            for (const s of sizes?.stats || []) {
                if (/phone/i.test(s.name || '')) phone += s.count ?? 0;
                else if (!/unknown/i.test(s.name || '')) desktop += s.count ?? 0;
            }
            return {
                total: Math.max(0, (tot?.total ?? 0) - own(loc)),
                previous: Math.max(0, (prevTot?.total ?? 0) - own(prevLoc)),
                refs: (refs?.stats || []).map((r: any) => ({ name: r.name || '(direct or unknown)', count: r.count ?? 0 })),
                phone, desktop,
                articles: articlesOf(hits),
            };
        };
        return { daily, periods: { '7': period(0), '30': period(1) }, articlesAllTime: articlesOf(allTimeHits) };
    } catch (e: any) {
        console.error('[insights] goatcounter:', e?.message ?? e);
        return null;
    }
}

/** Visitors per page for one console list: last N days and since counting began. */
export interface PathViews {
    /** Visitors in the last `days` days, by path. */
    recent: Map<string, number>;
    /** Visitors since GoatCounter started counting (22 Nov 2026), by path. */
    allTime: Map<string, number>;
    /** The most visited pages of the whole site in the last `days` days. */
    topPages: { path: string; title: string; count: number }[];
    days: number;
}

/**
 * Visitors per console page for /admin/report. Asks GoatCounter only for the paths given
 * (by name, 90 per call; the API returns at most 100 a call), so a big site costs a few
 * calls. GoatCounter can't split one page by country, so Romania (the owner's testing) is
 * still in these counts; browsers that opened /admin skip GoatCounter, which keeps most of
 * it out.
 */
export async function fetchGoatCounterPathViews(paths: string[], days = 30): Promise<PathViews | null> {
    const token = process.env.GOATCOUNTER_API_TOKEN;
    if (!token) return null;
    try {
        const now = new Date();
        const recentStart = new Date(now.getTime() - (days - 1) * 86400000);
        const chunks: string[][] = [];
        for (let i = 0; i < paths.length; i += 90) chunks.push(paths.slice(i, i + 90));

        const count = async (start: string) => {
            const out = new Map<string, number>();
            for (const chunk of chunks) {
                const q = `start=${start}&end=${day(now)}&limit=100&path_by_name=true&include_paths=${chunk.map(encodeURIComponent).join(',')}`;
                const body = await gcStrict(`/stats/hits?${q}`, token);
                for (const h of body?.hits || []) out.set(h.path, (out.get(h.path) ?? 0) + (h.count ?? 0));
            }
            return out;
        };
        const [recent, allTime, top] = await Promise.all([
            count(day(recentStart)),
            count(COUNTING_SINCE),
            gc(`/stats/hits?start=${day(recentStart)}&end=${day(now)}&limit=10`, token),
        ]);
        const topPages = (top?.hits || []).filter((h: any) => !h.event).map((h: any) => ({
            path: h.path,
            title: String(h.title || h.path).replace(/\s*[|·–-]\s*The Retro Circuit\s*$/i, '').trim() || h.path,
            count: h.count ?? 0,
        }));
        return { recent, allTime, topPages, days };
    } catch (e: any) {
        console.error('[report] goatcounter:', e?.message ?? e);
        return null;
    }
}
