'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from '../shell/AdminLink';
import { saveEarning } from '../../../app/actions/admin-stats';
import { BarList, Delta, Panel, Quiet, StatRow, StatTile } from '../kit/stats';
import { DayChart, Legend, type DayRow } from '../kit/charts';
import { MoreRows, ROW, TD, TDN, TableBox, Th } from '../kit/table';
import { counted } from '../kit/range';
import { adminInputClass } from '../shell/ui';
import { COUNTING_SINCE, addDays, monthName, shortDay } from '../../../lib/admin/ranges';
import { DEVICE, VIA, chartDays, inRange, num, pct, siteVisits, tally, topOf, usd, type Click, type Earning } from '../../../lib/admin/stats';
import { CLICKS_SINCE, shopColour, shopOrder, type TabProps } from './shared';

function EarningsBox({ earnings, today }: { earnings: Earning[]; today: string }) {
    const [y, m0] = today.split('-').map(Number);
    const months = Array.from({ length: 6 }, (_, i) => new Date(Date.UTC(y, m0 - 1 - i, 1)).toISOString().slice(0, 7));
    const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(earnings.map(e => [`${e.month}|${e.shop}`, String(e.amount)])));
    const [state, setState] = useState<Record<string, 'saving' | 'saved' | 'error'>>({});
    const [, startSave] = useTransition();
    const commit = (month: string, shop: Earning['shop']) => {
        const k = `${month}|${shop}`;
        const raw = (vals[k] ?? '').replace(/[$,\s]/g, '');
        const amount = raw === '' ? null : Number(raw);
        if (amount !== null && !Number.isFinite(amount)) { setState(s => ({ ...s, [k]: 'error' })); return; }
        if ((amount ?? undefined) === earnings.find(e => e.month === month && e.shop === shop)?.amount) return;
        setState(s => ({ ...s, [k]: 'saving' }));
        startSave(async () => {
            const r = await saveEarning(month, shop, amount);
            setState(s => ({ ...s, [k]: r.ok ? 'saved' : 'error' }));
        });
    };
    const amountOf = (k: string) => Number((vals[k] ?? '').replace(/[$,\s]/g, '')) || 0;
    const head = (s: string) => <><span className="inline-block w-2 h-2 mr-1.5" style={{ background: shopColour(s) }} aria-hidden="true" />{s}</>;
    return (
        <TableBox minWidth={480}>
            <thead><tr><Th>Month</Th><Th className="w-36">{head('Amazon')}</Th><Th className="w-36">{head('AliExpress')}</Th><Th right className="w-24">Total</Th></tr></thead>
            <tbody>
                {months.map(m => (
                    <tr key={m} className="border-t border-line">
                        <th scope="row" className={`${TD} text-left font-normal text-fg`}>{monthName(m)} {m.slice(0, 4)}</th>
                        {(['amazon', 'aliexpress'] as const).map(shop => {
                            const k = `${m}|${shop}`;
                            return (
                                <td key={shop} className="px-3 pt-2.5 pb-1">
                                    <input inputMode="decimal" placeholder="$0" value={vals[k] ?? ''} aria-label={`${shop === 'amazon' ? 'Amazon' : 'AliExpress'} earnings, ${monthName(m)}`}
                                        onChange={e => setVals(v => ({ ...v, [k]: e.target.value }))} onBlur={() => commit(m, shop)}
                                        onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                                        className={`${adminInputClass} h-9 font-mono tabular-nums ${state[k] === 'error' ? 'border-status-error' : ''}`} />
                                    <span className="block h-4 text-ds-caption text-fg-muted" role="status">{state[k] === 'saving' ? 'Saving' : state[k] === 'saved' ? 'Saved' : state[k] === 'error' ? 'Not saved' : ''}</span>
                                </td>
                            );
                        })}
                        <td className={`${TDN} text-fg`}>{usd(amountOf(`${m}|amazon`) + amountOf(`${m}|aliexpress`))}</td>
                    </tr>
                ))}
            </tbody>
        </TableBox>
    );
}

/** Buy clicks per console, split by shop. */
function perConsole(clicks: Click[]) {
    const m = new Map<string, { name: string; slug: string | null; total: number; byShop: Record<string, number> }>();
    for (const c of clicks) {
        const e = m.get(c.slug ?? c.name) ?? { name: c.name, slug: c.slug, total: 0, byShop: {} };
        e.total++; e.byShop[c.shop] = (e.byShop[c.shop] ?? 0) + 1;
        m.set(c.slug ?? c.name, e);
    }
    return [...m.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}

const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Bucharest' });

export default function MoneyTab({ stats, extras, dates }: TabProps) {
    const { range, shown, before, what, words, day, today, pickDay } = dates;
    const [rowsShown, setRowsShown] = useState(10);
    const [feedShown, setFeedShown] = useState(10);

    const clicks = useMemo(() => inRange(stats.clicks, shown), [stats.clicks, shown]);
    const earlier = counted(before, CLICKS_SINCE);
    const clicksBefore = earlier ? inRange(stats.clicks, earlier).length : null;
    // The rate only makes sense over days when both were counted.
    const from = shown.from < CLICKS_SINCE ? CLICKS_SINCE : shown.from;
    const rateOf = (n: number, visitors: number) => (visitors ? Math.round((n / visitors) * 1000) / 10 : null);
    const rate = rateOf(clicks.length, siteVisits(stats.traffic, { ...shown, kind: 'pick', from }));
    const rateBefore = earlier && clicksBefore != null ? rateOf(clicksBefore, siteVisits(stats.traffic, counted(earlier, COUNTING_SINCE))) : null;

    const shops = shopOrder(stats.clicks.map(c => c.shop)).filter(s => s === 'Amazon' || s === 'AliExpress' || inRange(stats.clicks, range).some(c => c.shop === s));
    const chart = useMemo<DayRow[]>(() => {
        const rows = new Map<string, DayRow>(chartDays(range).map(d => [d, { day: d }]));
        for (const c of stats.clicks) { const r = rows.get(c.day); if (r) r[c.shop] = (Number(r[c.shop]) || 0) + 1; }
        return [...rows.values()];
    }, [stats.clicks, range]);

    const consoles = useMemo(() => perConsole(clicks), [clicks]);
    const other = useMemo(() => topOf(tally(inRange(extras.otherClicks, shown), c => c.name), 8), [extras.otherClicks, shown]);
    const phone = clicks.filter(c => c.device === 'mobile').length;
    const known = clicks.filter(c => c.device).length;
    const month = today.slice(0, 7), last = addDays(`${month}-01`, -1).slice(0, 7);
    const earned = (m: string) => stats.earnings.filter(e => e.month === m).reduce((a, e) => a + e.amount, 0);
    const none = 'No buy clicks in these dates.';

    return (
        <>
            <StatRow>
                <StatTile label="Buy clicks" value={num(clicks.length)} sub={<Delta now={clicks.length} before={clicksBefore} what={what} />} />
                <StatTile label="Clicks per 100 visitors" value={rate ?? '–'} sub={rate == null ? 'Needs visitor numbers' : rateBefore == null ? 'How many visitors head to a shop' : <Delta now={rate} before={rateBefore} what={what} />} />
                <StatTile label="From a phone" value={known ? `${pct(phone, known)}%` : '–'} sub="Of all buy clicks" />
                <StatTile label={`Earned in ${monthName(month)}`} value={usd(earned(month))} sub={`${monthName(last)}: ${usd(earned(last))}. Typed in below.`} />
            </StatRow>
            <div className="mt-4 grid grid-cols-1 lg:grid-cols-6 gap-4">
                <Panel title="Buy clicks per day" className="lg:col-span-6" action={<Legend items={shops.map(s => ({ name: s, colour: shopColour(s) }))} />}>
                    <DayChart rows={chart} kind="bars" series={shops.map(s => ({ key: s, name: s, colour: shopColour(s) }))} selected={day} onPick={pickDay} today={today} label="Buy clicks per day" />
                </Panel>
                <Panel title="Most clicked consoles" action={words} className="lg:col-span-3" flush note="These sell. Keep their prices and shop links fresh, and feature them in guides.">
                    {consoles.length ? (
                        <>
                            <TableBox minWidth={440}>
                                <thead><tr><Th className="w-10">#</Th><Th>Console</Th>{shops.map(s => <Th key={s} right>{s}</Th>)}<Th right>Total</Th></tr></thead>
                                <tbody>
                                    {consoles.slice(0, rowsShown).map((c, i) => (
                                        <tr key={c.slug ?? c.name} className={ROW}>
                                            <td className={`${TD} font-mono text-ds-caption text-fg-muted`}>{i + 1}</td>
                                            <td className={TD}>{c.slug ? <Link href={`/admin/consoles/${c.slug}`} className="text-fg hover:text-page-2">{c.name}</Link> : <span className="text-fg-muted">{c.name}</span>}</td>
                                            {shops.map(s => <td key={s} className={`${TDN} text-fg-secondary`}>{c.byShop[s] ?? '·'}</td>)}
                                            <td className={`${TDN} text-fg`}>{c.total}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </TableBox>
                            <MoreRows shown={rowsShown} total={consoles.length} onMore={() => setRowsShown(n => n + 25)} />
                        </>
                    ) : <div className="p-5"><Quiet>{none}</Quiet></div>}
                </Panel>
                <Panel title="Every buy click" action={words} className="lg:col-span-3" flush note="Newest first, in Bucharest time.">
                    {clicks.length ? (
                        <>
                            <TableBox minWidth={440}>
                                <thead><tr><Th>When</Th><Th>Console</Th><Th>Shop</Th><Th>Pressed on</Th></tr></thead>
                                <tbody>
                                    {clicks.slice(0, feedShown).map((c, i) => (
                                        <tr key={`${c.at}${i}`} className={ROW}>
                                            <td className={`${TD} font-mono text-ds-caption text-fg-muted whitespace-nowrap`}>{shown.from === shown.to ? '' : `${shortDay(c.day)}, `}{clock(c.at)}</td>
                                            <td className={TD}>{c.slug ? <Link href={`/admin/consoles/${c.slug}`} className="text-fg hover:text-page-2">{c.name}</Link> : <span className="text-fg-muted">{c.name}</span>}</td>
                                            <td className={`${TD} whitespace-nowrap text-fg-secondary`}><span className="inline-block w-2 h-2 mr-1.5" style={{ background: shopColour(c.shop) }} aria-hidden="true" />{c.shop}</td>
                                            <td className={`${TD} text-fg-secondary`}>{c.button}{c.device ? <span className="block text-ds-caption text-fg-muted">{DEVICE[c.device] ?? c.device}</span> : null}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </TableBox>
                            <MoreRows shown={feedShown} total={clicks.length} onMore={() => setFeedShown(n => n + 25)} />
                        </>
                    ) : <div className="p-5"><Quiet>{none}</Quiet></div>}
                </Panel>
                <div className="lg:col-span-3 grid gap-4 content-start">
                    <Panel title="Which button they press" action={words} note="Buttons nobody uses can go; busy ones deserve the best spot.">
                        <BarList rows={topOf(tally(clicks, c => c.button), 12)} empty={none} />
                    </Panel>
                    <Panel title="Phone or computer" action={words}>
                        <BarList rows={topOf(tally(clicks, c => DEVICE[c.device ?? ''] ?? 'Not saved (older click)'))} empty={none} />
                    </Panel>
                </div>
                <div className="lg:col-span-3 grid gap-4 content-start">
                    <Panel title="Which shop" action={words}><BarList rows={topOf(tally(clicks, c => c.shop))} empty={none} colourOf={shopColour} /></Panel>
                    <Panel title="What led to the click" action={words} note="The last tool used in the same tab before the click. Counted from 7 December.">
                        <BarList rows={topOf(tally(clicks, c => VIA[c.via ?? 'none'] ?? c.via))} empty={none} />
                    </Panel>
                    <Panel title="Other link clicks" action={words} note="Official pages, reviews and brand sites people opened. Not counted as buy clicks.">
                        <BarList rows={other} empty="None in these dates." />
                    </Panel>
                </div>
                <Panel title="Earnings by month" className="lg:col-span-6" flush
                    note="Amazon and AliExpress don’t share their numbers with the site, so copy each month’s total from their dashboards. It saves when you leave the box. Clear a box to remove it.">
                    <EarningsBox earnings={stats.earnings} today={today} />
                </Panel>
            </div>
        </>
    );
}
