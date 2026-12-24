'use client';

import { useMemo, useState, useTransition, type ReactNode } from 'react';
import Link from './shell/AdminLink';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { saveEarning, type InsightsData, type InsightClick, type InsightEvent } from '../../app/actions/insights';
import { colour } from './HubClicks';
import { StatRow, StatTile, Panel, chipClass } from './kit/stats';
import { adminInputClass } from './shell/ui';
import AwardsInsights from './AwardsInsights';

/**
 * One dashboard for buy clicks, what people look for, visitors and earnings (owner,
 * 2026-12-07). Everything is counted here from 60 days of rows, so switching between the
 * last 7 and 30 days, or clicking a day in a chart, narrows every box at once. Each number
 * is compared with the period (or day) just before it.
 */

type Range = 7 | 30;

const fmtDay = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fmtLongDay = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const fmtMonth = (m: string) => new Date(m + '-01T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const usd = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
const bump = (m: Map<string, number>, k: string | null | undefined, by = 1) => { if (k) m.set(k, (m.get(k) ?? 0) + by); };
const top = (m: Map<string, number>, n = 10) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
const VIA: Record<string, string> = { none: 'Straight from a page', finder: 'After the Finder', search: 'After a search', vs: 'After VS' };
const DEVICE: Record<string, string> = { mobile: 'Phone', tablet: 'Tablet', desktop: 'Desktop' };

/** "▲ 20% on the 7 days before", or a quiet note when there is nothing to compare with. */
function Delta({ now, before, what }: { now: number; before: number; what: string }) {
    if (!before && !now) return <span className="text-ds-caption text-fg-muted">none {what} either</span>;
    if (!before) return <span className="text-ds-caption text-fg-muted">none {what}</span>;
    const pct = Math.round(((now - before) / before) * 100);
    if (pct === 0) return <span className="text-ds-caption text-fg-muted">same as {what}</span>;
    return (
        <span className={`text-ds-caption tabular-nums ${pct > 0 ? 'text-status-success' : 'text-status-error'}`}>
            {pct > 0 ? '▲' : '▼'} {Math.abs(pct)}% on {what} ({before})
        </span>
    );
}

/** Bars, one per day, stacked by series. Each day is a button that picks it. */
function DayBars({ days, series, selected, onSelect, label, height = 'h-32' }: {
    days: string[]; series: { name: string; colour: string; values: Map<string, number> }[];
    selected: string | null; onSelect: (d: string) => void; label: string; height?: string;
}) {
    const totals = days.map(d => series.reduce((a, s) => a + (s.values.get(d) ?? 0), 0));
    const max = Math.max(1, ...totals);
    return (
        <div>
            <div className={`flex items-end gap-[3px] ${height}`} role="group" aria-label={`${label}. Pick a day to see just that day.`}>
                {days.map((d, i) => {
                    const t = totals[i];
                    const tip = `${fmtDay(d)}: ${t}${t && series.length > 1 ? ` (${series.filter(s => s.values.get(d)).map(s => `${s.name} ${s.values.get(d)}`).join(', ')})` : ''}`;
                    const dim = selected && selected !== d;
                    return (
                        <button key={d} type="button" title={tip} aria-label={tip} aria-pressed={selected === d} onClick={() => onSelect(d)}
                            className={`relative flex-1 h-full flex flex-col justify-end hover:bg-surface-raised focus-visible:outline focus-visible:outline-1 focus-visible:outline-fg ${selected === d ? 'bg-surface-raised' : ''}`}>
                            <span className={`flex flex-col justify-end w-full h-full ${dim ? 'opacity-30' : ''}`}>
                                {t === 0
                                    ? <span className={`block ${selected === d ? 'h-0.5 bg-fg' : 'h-px bg-line-strong'}`} />
                                    : series.filter(s => s.values.get(d)).map(s => (
                                        <span key={s.name} className="block w-full" style={{ height: `${((s.values.get(d) ?? 0) / max) * 100}%`, background: s.colour }} />
                                    ))}
                            </span>
                        </button>
                    );
                })}
            </div>
            <div className="flex justify-between mt-2 font-mono text-ds-caption text-fg-muted">
                <span>{days[0] ? fmtDay(days[0]) : ''}</span>
                <span>{selected ? '' : 'click a day to see just that day · '}highest day: {totals.some(Boolean) ? max : 0}</span>
                <span>Today</span>
            </div>
        </div>
    );
}

/** A labelled bar list: label, bar, number. */
function BarList({ rows, empty, colourOf, note }: { rows: [string, number][]; empty: string; colourOf?: (l: string) => string; note?: (l: string) => ReactNode }) {
    if (!rows.length) return <p className="text-ds-label font-normal text-fg-muted">{empty}</p>;
    const max = Math.max(1, ...rows.map(r => r[1]));
    return (
        <ul>
            {rows.map(([l, n]) => (
                <li key={l} className="grid grid-cols-[minmax(0,1fr)_48px] gap-3 items-center py-1.5">
                    <span className="min-w-0">
                        <span className="block truncate text-ds-label font-normal text-fg-secondary" title={l}>{l}</span>
                        {note?.(l)}
                        <span className="block h-1.5 mt-1 bg-surface-raised">
                            <span className="block h-full" style={{ width: `${(n / max) * 100}%`, background: colourOf?.(l) ?? 'var(--page)' }} />
                        </span>
                    </span>
                    <span className="text-right font-mono text-ds-caption text-fg tabular-nums">{n}</span>
                </li>
            ))}
        </ul>
    );
}

const Hint = ({ children }: { children: ReactNode }) => <p className="mb-3 text-ds-caption text-fg-muted">{children}</p>;
const SectionHead = ({ children, sub }: { children: ReactNode; sub: ReactNode }) => (
    <div className="mt-10 mb-3">
        <h2 className="text-ds-heading font-semibold text-fg">{children}</h2>
        <p className="text-ds-label font-normal text-fg-muted">{sub}</p>
    </div>
);

/** Everything counted from one slice of rows (a period or one day). */
function count(clicks: InsightClick[], events: InsightEvent[]) {
    const searches = new Map<string, number>(), searchTo = new Map<string, string>(), none = new Map<string, number>();
    const steps = new Map<number, number>(), stepTop = new Map<number, Map<string, number>>();
    const pairs = new Map<string, number>(), missing = new Map<string, number>(), missingFrom = new Map<string, string>();
    const picks = new Map<string, number>();
    let searchCount = 0, finderDone = 0, finderNone = 0, vsCount = 0, notFound = 0;
    let visits = 0, returning = 0, back7 = 0;
    for (const e of events) {
        const p = e.props;
        switch (e.name) {
            case 'search': {
                searchCount++;
                const q = String(p.q ?? '').trim();
                bump(searches, q);
                if (p.results === 0) bump(none, q);
                if (p.to && !searchTo.has(q)) searchTo.set(q, String(p.to));
                break;
            }
            case 'search_none': bump(none, String(p.q ?? '').trim().toLowerCase()); break;
            case 'finder_answer': {
                const s = Number(p.step);
                if (!s) break;
                steps.set(s, (steps.get(s) ?? 0) + 1);
                const m = stepTop.get(s) ?? new Map<string, number>();
                bump(m, String(p.label ?? p.answer ?? ''));
                stepTop.set(s, m);
                break;
            }
            case 'finder_results': finderDone++; if (!p.count) finderNone++; break;
            case 'finder_pick': if (p.slug) bump(picks, `${p.slug} (${p.action})`); break;
            case 'visit': visits++; if (p.returning) { returning++; if (Number(p.days) <= 7) back7++; } break;
            case 'vs_pick': if (p.a && p.b) { vsCount++; bump(pairs, [p.a, p.b].sort().join(' vs ')); } break;
            case 'not_found': {
                const url = String(p.url ?? '');
                if (!url) break;
                notFound++;
                bump(missing, url);
                if (p.from && !missingFrom.has(url)) missingFrom.set(url, String(p.from));
                break;
            }
        }
    }
    const shops = new Map<string, number>(), buttons = new Map<string, number>(), via = new Map<string, number>(), devices = new Map<string, number>();
    const perConsole = new Map<string, { name: string; slug: string | null; total: number; byShop: Record<string, number> }>();
    let priced = 0, pricedN = 0;
    for (const c of clicks) {
        bump(shops, c.shop); bump(buttons, c.button);
        bump(via, VIA[c.via ?? 'none'] ?? c.via ?? 'none');
        bump(devices, DEVICE[c.device ?? ''] ?? 'Not saved (older click)');
        const k = c.slug ?? c.name;
        const e = perConsole.get(k) ?? { name: c.name, slug: c.slug, total: 0, byShop: {} };
        e.total++; e.byShop[c.shop] = (e.byShop[c.shop] ?? 0) + 1;
        perConsole.set(k, e);
        if (c.price != null) { priced += c.price; pricedN++; }
    }
    return {
        clicks: clicks.length, searchCount, finderDone, finderNone, vsCount, notFound, visits, returning, back7,
        searches, searchTo, none, steps, stepTop, pairs, missing, missingFrom, picks,
        shops, buttons, via, devices, priced, pricedN,
        consoles: [...perConsole.values()].sort((a, b) => b.total - a.total),
    };
}

/** count() over the rows whose day is in a comma-joined list of days. */
function countDays(data: InsightsData, key: string) {
    const s = new Set(key ? key.split(',') : []);
    return count(data.clicks.filter(r => s.has(r.day)), data.events.filter(r => s.has(r.day)));
}

function EarningsBox({ earnings }: { earnings: InsightsData['earnings'] }) {
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, i) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)).toISOString().slice(0, 7));
    const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(earnings.map(e => [`${e.month}|${e.shop}`, String(e.amount)])));
    const [state, setState] = useState<Record<string, 'saving' | 'saved' | 'error'>>({});
    const [, start] = useTransition();
    const commit = (month: string, shop: 'amazon' | 'aliexpress') => {
        const k = `${month}|${shop}`;
        const raw = (vals[k] ?? '').replace(/[$,\s]/g, '');
        const before = earnings.find(e => e.month === month && e.shop === shop)?.amount;
        const amount = raw === '' ? null : Number(raw);
        if (amount !== null && !Number.isFinite(amount)) { setState(s => ({ ...s, [k]: 'error' })); return; }
        if ((amount ?? undefined) === before) return;
        setState(s => ({ ...s, [k]: 'saving' }));
        start(async () => {
            const r = await saveEarning(month, shop, amount);
            setState(s => ({ ...s, [k]: r.ok ? 'saved' : 'error' }));
        });
    };
    const num = (k: string) => Number((vals[k] ?? '').replace(/[$,\s]/g, '')) || 0;
    return (
        <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-ds-label font-normal">
            <thead>
                <tr className="text-ds-caption text-fg-muted text-left">
                    <th className="font-normal py-1.5">Month</th>
                    <th className="font-normal py-1.5 w-32"><span className="inline-block w-2 h-2 mr-1.5" style={{ background: colour('Amazon') }} aria-hidden="true" />Amazon</th>
                    <th className="font-normal py-1.5 w-32"><span className="inline-block w-2 h-2 mr-1.5" style={{ background: colour('AliExpress') }} aria-hidden="true" />AliExpress</th>
                    <th className="font-normal py-1.5 text-right w-20">Total</th>
                </tr>
            </thead>
            <tbody>
                {months.map(m => (
                    <tr key={m} className="border-t border-line">
                        <td className="py-2 pr-3 text-fg">{fmtMonth(m)}</td>
                        {(['amazon', 'aliexpress'] as const).map(shop => {
                            const k = `${m}|${shop}`;
                            return (
                                <td key={shop} className="py-1.5 pr-3">
                                    <input inputMode="decimal" placeholder="$0" value={vals[k] ?? ''} aria-label={`${shop === 'amazon' ? 'Amazon' : 'AliExpress'} earnings, ${fmtMonth(m)}`}
                                        onChange={e => setVals(v => ({ ...v, [k]: e.target.value }))} onBlur={() => commit(m, shop)}
                                        onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                                        className={`${adminInputClass} h-9 font-mono tabular-nums ${state[k] === 'error' ? 'border-status-error' : ''}`} />
                                    <span className="block h-4 text-ds-caption text-fg-muted">{state[k] === 'saving' ? 'Saving' : state[k] === 'saved' ? 'Saved' : state[k] === 'error' ? 'Not saved' : ''}</span>
                                </td>
                            );
                        })}
                        <td className="py-2 text-right font-mono tabular-nums text-fg">{usd(num(`${m}|amazon`) + num(`${m}|aliexpress`))}</td>
                    </tr>
                ))}
            </tbody>
        </table>
        </div>
    );
}

export default function InsightsClient({ data, initialDay, initialRange }: { data: InsightsData; initialDay: string | null; initialRange: Range }) {
    const [range, setRange] = useState<Range>(initialRange);
    const allDays = data.days;
    const [day, setDay] = useState<string | null>(initialDay && allDays.slice(-30).includes(initialDay) ? initialDay : null);
    const [showAll, setShowAll] = useState(false);

    const shownDays = allDays.slice(-range);
    const beforeDays = allDays.slice(-2 * range, -range);
    const idx = day ? allDays.indexOf(day) : -1;
    const prevDay = idx > 0 ? allDays[idx - 1] : null;

    const sync = (d: string | null, r: Range) => {
        try {
            const url = new URL(window.location.href);
            if (d) url.searchParams.set('day', d); else url.searchParams.delete('day');
            if (r === 7) url.searchParams.set('range', '7'); else url.searchParams.delete('range');
            window.history.replaceState(null, '', url);
        } catch { /* ignore */ }
    };
    const pick = (d: string | null) => { setDay(d); setShowAll(false); sync(d, range); };
    const pickRange = (r: Range) => { setRange(r); setDay(null); setShowAll(false); sync(null, r); };

    const nowKey = (day ? [day] : shownDays).join();
    const thenKey = (day ? (prevDay ? [prevDay] : []) : beforeDays).join();
    const now = useMemo(() => countDays(data, nowKey), [data, nowKey]);
    const then = useMemo(() => countDays(data, thenKey), [data, thenKey]);
    // Clicks on official, archived, review and brand-site links, for the same days (not buy clicks).
    const official = useMemo(() => {
        const s = new Set(nowKey ? nowKey.split(',') : []);
        const m = new Map<string, number>();
        for (const c of data.officialClicks ?? []) if (s.has(c.day)) bump(m, c.name);
        return m;
    }, [data, nowKey]);
    // The awards box counts the same days from the raw rows (it needs each visit's tab).
    const slice = useMemo(() => {
        const s = new Set(nowKey ? nowKey.split(',') : []);
        return { events: data.events.filter(e => e.name === 'awards' && s.has(e.day)), clicks: data.clicks.filter(c => s.has(c.day)) };
    }, [data, nowKey]);
    const what = day ? 'the day before' : `the ${range} days before`;

    // Visitors: exact for a period, scaled per day (see fetchGoatCounterInsights).
    const v = data.visitors;
    const vDaily = useMemo(() => new Map((v?.daily ?? []).map(d => [d.day, d.count])), [v]);
    const visitorsNow = v ? (day ? vDaily.get(day) ?? 0 : v.periods[String(range) as '7' | '30'].total) : null;
    const visitorsThen = v ? (day ? (prevDay ? vDaily.get(prevDay) ?? 0 : 0) : v.periods[String(range) as '7' | '30'].previous) : null;
    const per100 = (c: number, vis: number | null) => (vis ? Math.round((c / vis) * 1000) / 10 : null);
    const rateNow = per100(now.clicks, visitorsNow), rateThen = per100(then.clicks, visitorsThen);

    // Per-day series for the charts.
    const shopNames = ['Amazon', 'AliExpress', ...Array.from(new Set(data.clicks.map(c => c.shop))).filter(s => s !== 'Amazon' && s !== 'AliExpress')];
    const clickSeries = shopNames.map(s => {
        const m = new Map<string, number>();
        for (const c of data.clicks) if (c.shop === s) bump(m, c.day);
        return { name: s, colour: colour(s), values: m };
    }).filter(s => s.values.size || s.name === 'Amazon');
    const visitorSeries = [{ name: 'Visitors', colour: 'var(--page)', values: vDaily }];

    const thisMonth = new Date().toISOString().slice(0, 7);
    const lastMonth = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
    const earned = (m: string) => data.earnings.filter(e => e.month === m).reduce((a, e) => a + e.amount, 0);

    const consoles = showAll ? now.consoles : now.consoles.slice(0, 10);
    const shopCols = shopNames.filter(s => now.consoles.some(c => c.byShop[s]) || s === 'Amazon' || s === 'AliExpress');
    const stepBtn = 'w-9 h-9 flex items-center justify-center border border-line-strong text-fg-secondary hover:text-fg hover:border-fg-muted disabled:opacity-30 disabled:pointer-events-none';
    const periodWord = day ? 'that day' : `in the last ${range} days`;
    const dayOnlyNote = day ? <p className="mt-3 text-ds-caption text-fg-muted">GoatCounter only gives this for a whole period, so it shows the last {range} days.</p> : null;

    return (
        <div>
            {/* Period switch and the picked day */}
            <div className="flex flex-wrap items-center gap-2 mb-4">
                {([7, 30] as Range[]).map(r => (
                    <button key={r} type="button" onClick={() => pickRange(r)} aria-pressed={!day && range === r} className={chipClass(!day && range === r)}>Last {r} days</button>
                ))}
                <span className="text-ds-caption text-fg-muted ml-1">Compared with {day ? 'the day before' : `the ${range} days before`}. Days are UTC.</span>
            </div>
            {day && (
                <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 border border-line bg-surface-raised px-3 py-2">
                    <span className="flex items-center gap-1">
                        <button type="button" className={stepBtn} onClick={() => pick(allDays[idx - 1])} disabled={idx <= allDays.length - 30} aria-label="Day before"><ChevronLeft size={16} strokeWidth={1.5} /></button>
                        <button type="button" className={stepBtn} onClick={() => pick(allDays[idx + 1])} disabled={idx >= allDays.length - 1} aria-label="Day after"><ChevronRight size={16} strokeWidth={1.5} /></button>
                    </span>
                    <span className="text-ds-body font-semibold text-fg">Showing {fmtLongDay(day)} only</span>
                    <button type="button" onClick={() => pick(null)}
                        className="ml-auto flex items-center gap-1.5 h-9 px-3 border border-line-strong text-ds-label font-normal text-fg-secondary hover:text-fg hover:border-fg-muted">
                        <X size={14} strokeWidth={1.5} aria-hidden="true" /> Back to last {range} days
                    </button>
                </div>
            )}

            <StatRow>
                <StatTile label="Buy clicks" value={now.clicks} sub={<Delta now={now.clicks} before={then.clicks} what={what} />} />
                <StatTile label="Visitors" value={visitorsNow ?? '–'}
                    sub={visitorsNow == null
                        ? <span className="text-ds-caption text-fg-muted">{data.hasVisitorToken ? 'GoatCounter didn’t answer' : 'Needs the GoatCounter key, see below'}</span>
                        : <Delta now={visitorsNow} before={visitorsThen ?? 0} what={what} />} />
                <StatTile label="Buy clicks per 100 visitors" value={rateNow ?? '–'}
                    sub={rateNow == null ? <span className="text-ds-caption text-fg-muted">Needs visitor numbers</span>
                        : rateThen == null ? <span className="text-ds-caption text-fg-muted">nothing to compare {what}</span>
                            : <Delta now={rateNow} before={rateThen} what={what} />} />
                <StatTile label={`Earned in ${fmtMonth(thisMonth).split(' ')[0]}`} value={usd(earned(thisMonth))}
                    sub={<span className="text-ds-caption text-fg-muted">{fmtMonth(lastMonth).split(' ')[0]}: {usd(earned(lastMonth))}. Typed in below.</span>} />
            </StatRow>
            <div className="mt-px"><StatRow>
                <StatTile label="Searches" value={now.searchCount} sub={<Delta now={now.searchCount} before={then.searchCount} what={what} />} />
                <StatTile label="Finder: reached the 3 picks" value={now.finderDone} sub={<Delta now={now.finderDone} before={then.finderDone} what={what} />} />
                <StatTile label="VS pairs picked" value={now.vsCount} sub={<Delta now={now.vsCount} before={then.vsCount} what={what} />} />
                <StatTile label="Missing pages hit" value={now.notFound} tone={now.notFound ? 'warning' : undefined}
                    sub={<Delta now={now.notFound} before={then.notFound} what={what} />} />
            </StatRow></div>
            {/* New vs returning (fixes batch 1): one `visit` event per browser per day, no id. */}
            <div className="mt-px"><StatRow cols={3}>
                <StatTile label="Browser-days counted" value={now.visits}
                    sub={<span className="text-ds-caption text-fg-muted">One per browser per day. Counting started 10 Dec 2026.</span>} />
                <StatTile label="Came back" value={now.visits ? `${Math.round((now.returning / now.visits) * 100)}%` : '–'}
                    sub={<span className="text-ds-caption text-fg-muted">{now.returning} had been here on an earlier day</span>} />
                <StatTile label="Came back within a week" value={now.back7}
                    sub={<span className="text-ds-caption text-fg-muted">5 to 10% coming back is normal for a buying site</span>} />
            </StatRow></div>

            {/* Money */}
            <SectionHead sub="Where visitors leave for a shop, and what it earns.">Money</SectionHead>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Panel title="Buy clicks per day" className="lg:col-span-2" action={
                    <span className="flex flex-wrap gap-x-4">{clickSeries.map(s => (
                        <span key={s.name} className="flex items-center gap-1.5"><span className="w-2 h-2" style={{ background: s.colour }} aria-hidden="true" />{s.name}</span>
                    ))}</span>}>
                    <DayBars days={shownDays} series={clickSeries} selected={day} onSelect={d => pick(d === day ? null : d)} label="Buy clicks per day" />
                </Panel>
                <Panel title="Most clicked consoles" className="lg:col-span-2">
                    <Hint>These sell. Keep their prices and shop links fresh, and feature them in guides.</Hint>
                    {now.consoles.length === 0 ? <p className="text-ds-label font-normal text-fg-muted">No clicks {periodWord}.</p> : (
                        <table className="w-full text-ds-label font-normal">
                            <thead>
                                <tr className="text-ds-caption text-fg-muted text-left">
                                    <th className="font-normal py-1.5">Console</th>
                                    {shopCols.map(s => <th key={s} className="font-normal py-1.5 text-right w-24">{s}</th>)}
                                    <th className="font-normal py-1.5 text-right w-16">Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {consoles.map(c => (
                                    <tr key={c.slug ?? c.name} className="border-t border-line">
                                        <td className="py-2 pr-3 truncate max-w-0 w-full">
                                            {c.slug ? <Link href={`/admin/consoles/${c.slug}`} className="text-fg hover:text-page-2">{c.name}</Link> : <span className="text-fg-muted">{c.name}</span>}
                                        </td>
                                        {shopCols.map(s => <td key={s} className="py-2 text-right font-mono tabular-nums text-fg-secondary">{c.byShop[s] ?? '·'}</td>)}
                                        <td className="py-2 text-right font-mono tabular-nums text-fg">{c.total}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                    {now.consoles.length > 10 && (
                        <button type="button" onClick={() => setShowAll(x => !x)} className="mt-2 text-ds-caption text-fg-secondary hover:text-fg">
                            {showAll ? 'Show top 10' : `Show all ${now.consoles.length}`}
                        </button>
                    )}
                </Panel>
                <Panel title="Which shop">
                    <Hint>Where the clicks went.</Hint>
                    <BarList rows={top(now.shops)} empty={`No clicks ${periodWord}.`} colourOf={colour} />
                </Panel>
                <Panel title="Other link clicks">
                    <Hint>Official pages, reviews and brand sites people opened. Not counted as buy clicks.</Hint>
                    <BarList rows={top(official, 12)} empty={`No clicks ${periodWord}.`} />
                </Panel>
                <Panel title="What led to the click">
                    <Hint>The last tool used in the same tab before the click. Counted from 7 Dec.</Hint>
                    <BarList rows={top(now.via)} empty={`No clicks ${periodWord}.`} />
                </Panel>
                <Panel title="Which button">
                    <Hint>Buttons nobody uses can go; busy ones deserve the best spot.</Hint>
                    <BarList rows={top(now.buttons, 12)} empty={`No clicks ${periodWord}.`} />
                </Panel>
                <Panel title="Phone or desktop">
                    <Hint>Check the busier one first when you change a page.</Hint>
                    <h3 className="text-ds-label font-semibold text-fg mb-1">Buy clicks</h3>
                    <BarList rows={top(now.devices)} empty={`No clicks ${periodWord}.`} />
                    {v && (() => {
                        const p = v.periods[String(range) as '7' | '30'];
                        const all = p.phone + p.desktop;
                        return all ? (
                            <>
                                <h3 className="text-ds-label font-semibold text-fg mt-4 mb-1">Visitors</h3>
                                <BarList rows={[['Phone', p.phone], ['Tablet or desktop', p.desktop]]} empty="" />
                                {dayOnlyNote}
                            </>
                        ) : null;
                    })()}
                </Panel>
                <Panel title="Earnings by month" className="lg:col-span-2">
                    <Hint>Amazon and AliExpress don’t share their numbers with the site, so copy each month’s total from their dashboards. It saves when you leave the box. Clear a box to remove it.</Hint>
                    <EarningsBox earnings={data.earnings} />
                </Panel>
            </div>

            {/* Visitors */}
            <SectionHead sub="From GoatCounter, without your own visits from Romania.">Visitors</SectionHead>
            {!v ? (
                <div className="border border-line bg-surface-card p-5 text-ds-label font-normal text-fg-secondary">
                    {data.hasVisitorToken
                        ? 'GoatCounter didn’t answer just now. Try again in a minute.'
                        : <>Visitor numbers need a GoatCounter key. In GoatCounter go to Settings, then API, and make a key with read access. Then in Vercel add it under Settings, Environment Variables as <span className="font-mono text-fg">GOATCOUNTER_API_TOKEN</span> for Production and redeploy.</>}
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <Panel title="Visitors per day">
                        <DayBars days={shownDays} series={visitorSeries} selected={day} onSelect={d => pick(d === day ? null : d)} label="Visitors per day" />
                        <p className="mt-3 text-ds-caption text-fg-muted">A single day’s count is close, not exact: Romania is taken out in proportion.</p>
                    </Panel>
                    <Panel title="Where visitors come from">
                        <Hint>Put more time into the places that already send people.</Hint>
                        <BarList rows={v.periods[String(range) as '7' | '30'].refs.map(r => [r.name, r.count] as [string, number])} empty="No visits." />
                        {dayOnlyNote}
                    </Panel>
                    <Panel title="Article views" className="lg:col-span-2">
                        <Hint>Visitors to each article, buying guide and awards page. Write more like the ones people read.</Hint>
                        {(() => {
                            const all = new Map((v.articlesAllTime ?? []).map(a => [a.title, a.count]));
                            const rows = (v.periods[String(range) as '7' | '30'].articles ?? []).map(a => [a.title, a.count] as [string, number]);
                            return <BarList rows={rows} empty="No article views."
                                note={l => all.has(l) ? <span className="block text-ds-caption text-fg-muted">{all.get(l)} since 22 Nov</span> : null} />;
                        })()}
                        {dayOnlyNote}
                    </Panel>
                </div>
            )}

            {/* Awards page (owner, 2026-12-24) */}
            <SectionHead sub="Who opens the Golden D-Pad Awards, how far they scroll and what they press.">Awards page</SectionHead>
            <AwardsInsights events={slice.events} clicks={slice.clicks} periodWord={periodWord} />

            {/* What people want */}
            <SectionHead sub="What visitors type, pick and compare.">What people want</SectionHead>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Panel title="Searched for, not on the site">
                    <Hint>Your shopping list for the next consoles to add.</Hint>
                    <BarList rows={top(now.none, 20)} empty={`None ${periodWord}.`} />
                </Panel>
                <Panel title="Top searches">
                    <Hint>What people type, and where the first of them ended up.</Hint>
                    <BarList rows={top(now.searches, 20)} empty={`None ${periodWord}.`}
                        note={l => now.searchTo.get(l) ? <span className="block font-mono text-ds-caption text-fg-muted truncate">→ {now.searchTo.get(l)}</span> : null} />
                </Panel>
                <Panel title="Finder: where people stop">
                    {/* Plain counts first, so the bars below can't be misread (owner, 2026-12-09). */}
                    <p className="mb-1 text-ds-label text-fg">
                        {now.steps.get(1) ?? 0} started · {now.finderDone} reached the 3 picks{now.finderNone ? ` · ${now.finderNone} got no match` : ''}
                    </p>
                    <Hint>
                        Each bar is how many people answered that question. A big drop means that question loses people.
                        Someone opening a saved or shared results link reaches the picks without answering, so &quot;reached&quot; can be higher than the bars.
                    </Hint>
                    <BarList rows={data.finderQuestions.map((q, i) => [`${i + 1}. ${q}`, now.steps.get(i + 1) ?? 0] as [string, number])} empty=""
                        note={l => {
                            const n = Number(l.split('.')[0]);
                            const m = now.stepTop.get(n);
                            const b = m && top(m, 1)[0];
                            if (!b) return null;
                            const total = now.steps.get(n) ?? 0;
                            return <span className="block font-mono text-ds-caption text-fg-muted truncate">
                                {b[1] < 2 && total > 1 ? 'No favourite answer yet' : `Top answer: ${b[0]} (${b[1]} of ${total})`}
                            </span>;
                        }} />
                </Panel>
                <Panel title="Pairs people compare">
                    <Hint>A pair picked often deserves a written comparison page.</Hint>
                    <BarList rows={top(now.pairs, 15)} empty={`None ${periodWord}.`} />
                </Panel>
                <Panel title="Finder picks people clicked">
                    <Hint>Which of the 3 picks people opened. page = full specs, buy = shop button, vs = compare.</Hint>
                    <BarList rows={top(now.picks)} empty={`None ${periodWord}.`} />
                </Panel>
            </div>

            {/* Fix these */}
            <SectionHead sub="Things that are broken for real visitors.">Fix these</SectionHead>
            <Panel title="Links that lead nowhere">
                <Hint>Real visitors hit these missing pages (bot probes are hidden). Make the page, or ask for a redirect to the closest one.</Hint>
                <BarList rows={top(now.missing, 20)} empty={`None ${periodWord}.`}
                    note={l => now.missingFrom.get(l) ? <span className="block font-mono text-ds-caption text-fg-muted truncate">from {now.missingFrom.get(l)}</span> : null} />
            </Panel>

            {day && (() => {
                const list = data.clicks.filter(c => c.day === day);
                if (!list.length) return null;
                return (
                    <section className="mt-4 border border-line bg-surface-card p-5">
                        <h2 className="text-ds-body font-semibold text-fg mb-2">Each buy click that day</h2>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[640px] text-ds-label font-normal">
                                <thead>
                                    <tr className="text-ds-caption text-fg-muted text-left">
                                        <th className="font-normal py-1.5 w-16">Time</th>
                                        <th className="font-normal py-1.5">Console</th>
                                        <th className="font-normal py-1.5">Shop</th>
                                        <th className="font-normal py-1.5">Button</th>
                                        <th className="font-normal py-1.5">Device</th>
                                        <th className="font-normal py-1.5">From page</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {list.map((c, i) => (
                                        <tr key={`${c.at}-${i}`} className="border-t border-line align-top">
                                            <td className="py-2 pr-3 font-mono tabular-nums text-fg-secondary" suppressHydrationWarning>{fmtTime(c.at)}</td>
                                            <td className="py-2 pr-3">{c.slug ? <Link href={`/admin/consoles/${c.slug}`} className="text-fg hover:text-page-2">{c.name}</Link> : <span className="text-fg-muted">{c.name}</span>}</td>
                                            <td className="py-2 pr-3 text-fg-secondary whitespace-nowrap"><span className="inline-block w-2 h-2 mr-1.5" style={{ background: colour(c.shop) }} aria-hidden="true" />{c.shop}</td>
                                            <td className="py-2 pr-3 text-fg-secondary">{c.button}</td>
                                            <td className="py-2 pr-3 text-fg-secondary">{DEVICE[c.device ?? ''] ?? '·'}</td>
                                            <td className="py-2 font-mono text-ds-caption text-fg-muted break-all"><a href={c.from} target="_blank" rel="noreferrer" className="hover:text-fg">{c.from}</a></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <p className="mt-3 text-ds-caption text-fg-muted">Days are counted in UTC, so a day starts at 2 am Bucharest time. Times are in your own time.</p>
                    </section>
                );
            })()}
        </div>
    );
}
