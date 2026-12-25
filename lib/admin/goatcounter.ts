/**
 * GoatCounter's API, one call at a time.
 *
 * Needs GOATCOUNTER_API_TOKEN (GoatCounter → Settings → API, read access is enough). Nothing in
 * the admin calls this while a page loads: lib/admin/traffic-sync.ts copies the numbers into our
 * own tables, and the pages read those.
 *
 * GoatCounter allows 4 calls a second (the owner's key hit 429s when Insights fired 14 at once,
 * 2026-12-08), so calls go out 300 ms apart, and a 429 waits for the reset and tries once more.
 */

const SITE = process.env.GOATCOUNTER_SITE || 'https://theretrocircuit.goatcounter.com';
/** Visits from Romania are the owner's own testing (2026-11-28). */
const OWN_COUNTRY = 'RO';
const GAP_MS = 300;

export const hasGoatCounterToken = () => !!process.env.GOATCOUNTER_API_TOKEN;

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
let queue: Promise<unknown> = Promise.resolve();

async function request(path: string, retry = true): Promise<any> {
    const res = await fetch(`${SITE}/api/v0${path}`, {
        headers: { Authorization: `Bearer ${process.env.GOATCOUNTER_API_TOKEN}`, 'Content-Type': 'application/json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(20_000),
    });
    if (retry && (res.status === 429 || res.status >= 500)) {
        const reset = Number(res.headers.get('X-Rate-Limit-Reset')) || 1;
        await sleep(Math.min(5, reset) * 1000 + 100);
        return request(path, false);
    }
    if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`GoatCounter ${res.status} on ${path.split('?')[0]}: ${text.slice(0, 200)}`);
    }
    return res.json();
}

/** One call, queued behind the others. */
function call(path: string): Promise<any> {
    const run = queue.then(() => request(path));
    queue = run.then(() => sleep(GAP_MS), () => sleep(GAP_MS));
    return run;
}

/** Whole days need a time on the end: a bare date means midnight, which drops the last day. */
const range = (from: string, to: string) => `start=${from}T00:00:00Z&end=${to}T23:59:59Z`;

export interface PageHit { path: string; title: string; days: { day: string; count: number }[] }

/** Every page seen between two days, with its visitors per day. Events (awards clicks) are left out. */
export async function pageHits(from: string, to: string): Promise<PageHit[]> {
    const out: PageHit[] = [];
    const seen: number[] = [];
    // 100 pages a call; the next call names the ones already read.
    for (let i = 0; i < 20; i++) {
        const body = await call(`/stats/hits?${range(from, to)}&group=day&limit=100${seen.length ? `&exclude_paths=${seen.join(',')}` : ''}`);
        const hits: any[] = body?.hits ?? [];
        for (const h of hits) {
            if (h.path_id != null) seen.push(h.path_id);
            if (h.event) continue;
            out.push({
                path: String(h.path ?? ''),
                title: String(h.title ?? ''),
                days: (h.stats ?? []).map((s: any) => ({ day: String(s.day).slice(0, 10), count: Number(s.daily) || 0 })),
            });
        }
        if (!body?.more || hits.length === 0) break;
    }
    return out;
}

export interface DayExtras { ownShare: number; refs: [string, number][] }

/** What GoatCounter only gives for a whole period, asked for one day: the owner's share and where people came from. */
export async function dayExtras(day: string): Promise<DayExtras> {
    const [places, refs] = await Promise.all([
        call(`/stats/locations?${range(day, day)}&limit=100`),
        call(`/stats/toprefs?${range(day, day)}&limit=50`),
    ]);
    const all = (places?.stats ?? []).reduce((a: number, l: any) => a + (l.count ?? 0), 0);
    const own = (places?.stats ?? []).find((l: any) => l.id === OWN_COUNTRY)?.count ?? 0;
    return {
        ownShare: all ? own / all : 0,
        refs: (refs?.stats ?? []).map((r: any) => [String(r.name ?? ''), Number(r.count) || 0] as [string, number]),
    };
}
