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

async function gc(path: string, token: string): Promise<any> {
    const res = await fetch(`${SITE}/api/v0${path}`, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        next: { revalidate: 3600 },
    });
    if (!res.ok) throw new Error(`GoatCounter ${res.status}`);
    return res.json();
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
            gc(`/stats/total?${range(start, now)}`, token),
            gc(`/stats/total?${range(prevStart, start)}`, token),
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
