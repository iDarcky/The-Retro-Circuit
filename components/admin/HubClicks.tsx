'use client';

import { useMemo, useState } from 'react';
import Link from './shell/AdminLink';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { HubClicks as Clicks, HubClick } from '../../app/actions/admin-hub';

/**
 * Buy clicks over the last 30 days: a daily chart split by shop, then clicks per console
 * (with a column per shop) and per button. Each click is a visitor leaving for a shop.
 * Clicking a day in the chart narrows everything below to that day and lists its clicks.
 */

const SHOP_COLOURS: Record<string, string> = { Amazon: '#ff9900', AliExpress: '#e62e04' };
const OTHER = '#a1a1aa';
export const colour = (s: string) => SHOP_COLOURS[s] ?? OTHER;

export const shopsOf = (clicks: Clicks) => Array.from(new Set(clicks.daily.flatMap(d => Object.keys(d.byShop))))
    .sort((a, b) => (SHOP_COLOURS[b] ? 1 : 0) - (SHOP_COLOURS[a] ? 1 : 0));
const fmtDay = (d: string) => d ? new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '';
const fmtLongDay = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const plural = (n: number) => `${n} click${n === 1 ? '' : 's'}`;

/**
 * The 30-day chart: one column per day, stacked by shop. With `onSelect` each day is a
 * button (the picked one stays bright, the rest dim); with `hrefFor` each day is a link.
 */
export function DailyClicks({ clicks, height = 'h-32', selected = null, onSelect, hrefFor }: {
    clicks: Clicks; height?: string; selected?: string | null;
    onSelect?: (day: string) => void; hrefFor?: (day: string) => string;
}) {
    const shops = shopsOf(clicks);
    const dayTotal = (d: Clicks['daily'][number]) => Object.values(d.byShop).reduce((a, b) => a + b, 0);
    const max = Math.max(1, ...clicks.daily.map(dayTotal));
    const clickable = !!(onSelect || hrefFor);
    return (
        <div>
            <div className={`flex items-end gap-[3px] ${height}`} role={clickable ? 'group' : 'img'}
                aria-label={`Daily buy clicks over 30 days, highest day ${clicks.monthTotal ? max : 0}${clickable ? '. Pick a day to see just that day.' : ''}`}>
                {clicks.daily.map(d => {
                    const total = dayTotal(d);
                    const label = `${fmtDay(d.day)}: ${plural(total)}${total ? ` (${Object.entries(d.byShop).map(([s, n]) => `${s} ${n}`).join(', ')})` : ''}`;
                    const dim = selected && selected !== d.day;
                    const bars = (
                        <span className={`flex flex-col justify-end w-full h-full ${dim ? 'opacity-30' : ''}`}>
                            {total === 0
                                ? <span className={`block ${selected === d.day ? 'h-0.5 bg-fg' : 'h-px bg-line-strong'}`} />
                                : shops.filter(s => d.byShop[s]).map(s => (
                                    <span key={s} className="block w-full" style={{ height: `${(d.byShop[s] / max) * 100}%`, background: colour(s) }} />
                                ))}
                        </span>
                    );
                    const cls = `relative flex-1 h-full flex flex-col justify-end ${clickable ? 'hover:bg-surface-raised focus-visible:outline focus-visible:outline-1 focus-visible:outline-fg' : ''} ${selected === d.day ? 'bg-surface-raised' : ''}`;
                    if (hrefFor) return <Link key={d.day} href={hrefFor(d.day)} className={cls} title={label} aria-label={label}>{bars}</Link>;
                    if (onSelect) return (
                        <button key={d.day} type="button" className={cls} title={label} aria-label={label}
                            aria-pressed={selected === d.day} onClick={() => onSelect(d.day)}>{bars}</button>
                    );
                    return <div key={d.day} className={cls} title={label}>{bars}</div>;
                })}
            </div>
            <div className="flex justify-between mt-2 font-mono text-ds-caption text-fg-muted">
                <span>{fmtDay(clicks.daily[0]?.day ?? '')}</span>
                <span>{clickable && !selected ? 'click a day to see just that day · ' : ''}highest day: {clicks.monthTotal ? max : 0}</span>
                <span>Today</span>
            </div>
        </div>
    );
}

/** Coloured squares naming each shop. */
export function ShopLegend({ clicks }: { clicks: Clicks }) {
    const shops = shopsOf(clicks);
    return (
        <span className="flex flex-wrap gap-x-4 text-ds-caption text-fg-secondary">
            {(shops.length ? shops : ['Amazon']).map(s => (
                <span key={s} className="flex items-center gap-1.5">
                    <span className="w-2 h-2" style={{ background: colour(s) }} aria-hidden="true" />{s}
                </span>
            ))}
        </span>
    );
}

/** Per console and per button, worked out from a list of clicks (one day's). */
function tally(list: HubClick[]) {
    const perConsole = new Map<string, Clicks['byConsole'][number]>();
    const buttons = new Map<string, number>();
    const shops = new Map<string, number>();
    for (const c of list) {
        const key = c.slug ?? c.name;
        const e = perConsole.get(key) ?? { name: c.name, slug: c.slug, total: 0, byShop: {} };
        e.total++; e.byShop[c.shop] = (e.byShop[c.shop] || 0) + 1;
        perConsole.set(key, e);
        buttons.set(c.button, (buttons.get(c.button) || 0) + 1);
        shops.set(c.shop, (shops.get(c.shop) || 0) + 1);
    }
    return {
        byConsole: [...perConsole.values()].sort((a, b) => b.total - a.total),
        byButton: [...buttons.entries()].sort((a, b) => b[1] - a[1]).map(([button, count]) => ({ button, count })),
        byShop: [...shops.entries()].sort((a, b) => b[1] - a[1]),
    };
}

export default function HubClicks({ clicks, initialDay = null }: { clicks: Clicks; initialDay?: string | null }) {
    const [showAll, setShowAll] = useState(false);
    const days = clicks.daily.map(d => d.day);
    const [day, setDay] = useState<string | null>(initialDay && days.includes(initialDay) ? initialDay : null);
    const shops = shopsOf(clicks);
    const dayList = useMemo(() => (day ? (clicks.list ?? []).filter(c => c.day === day) : []), [clicks.list, day]);
    const dayTally = useMemo(() => tally(dayList), [dayList]);
    const view = day ? dayTally : { byConsole: clicks.byConsole, byButton: clicks.byButton };
    const consoles = showAll ? view.byConsole : view.byConsole.slice(0, 10);
    const btnMax = Math.max(1, ...view.byButton.map(b => b.count));
    const idx = day ? days.indexOf(day) : -1;
    const pick = (d: string | null) => {
        setDay(d);
        setShowAll(false);
        // Keep the address in step so a picked day survives a reload or can be shared.
        try {
            const url = new URL(window.location.href);
            if (d) url.searchParams.set('day', d); else url.searchParams.delete('day');
            window.history.replaceState(null, '', url);
        } catch { /* ignore */ }
    };
    const stepBtn = 'w-9 h-9 flex items-center justify-center border border-line-strong text-fg-secondary hover:text-fg hover:border-fg-muted disabled:opacity-30 disabled:pointer-events-none';

    return (
        <section className="mt-4 border border-line bg-surface-card" aria-labelledby="hub-clicks">
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-5 h-14 border-b border-line">
                <h2 id="hub-clicks" className="self-center text-ds-body-lg font-semibold">Buy clicks, last 30 days</h2>
                <span className="self-center font-mono text-ds-caption text-fg-muted tabular-nums">{clicks.monthTotal} in total</span>
                <span className="self-center ml-auto"><ShopLegend clicks={clicks} /></span>
            </div>

            <div className="px-5 pt-5"><DailyClicks clicks={clicks} selected={day} onSelect={d => pick(d === day ? null : d)} /></div>

            {day && (
                <div className="mt-5 mx-5 flex flex-wrap items-center gap-x-4 gap-y-2 border border-line bg-surface-raised px-3 py-2">
                    <span className="flex items-center gap-1">
                        <button type="button" className={stepBtn} onClick={() => pick(days[idx - 1])} disabled={idx <= 0} aria-label="Day before">
                            <ChevronLeft size={16} strokeWidth={1.5} />
                        </button>
                        <button type="button" className={stepBtn} onClick={() => pick(days[idx + 1])} disabled={idx >= days.length - 1} aria-label="Day after">
                            <ChevronRight size={16} strokeWidth={1.5} />
                        </button>
                    </span>
                    <span className="text-ds-body font-semibold text-fg">{fmtLongDay(day)}</span>
                    <span className="font-mono text-ds-caption text-fg-secondary tabular-nums">{plural(dayList.length)}</span>
                    {dayTally.byShop.length > 0 && (
                        <span className="flex flex-wrap gap-x-3 text-ds-caption text-fg-secondary tabular-nums">
                            {dayTally.byShop.map(([s, n]) => (
                                <span key={s} className="flex items-center gap-1.5">
                                    <span className="w-2 h-2" style={{ background: colour(s) }} aria-hidden="true" />{s} {n}
                                </span>
                            ))}
                        </span>
                    )}
                    <button type="button" onClick={() => pick(null)}
                        className="ml-auto flex items-center gap-1.5 h-9 px-3 border border-line-strong text-ds-label font-normal text-fg-secondary hover:text-fg hover:border-fg-muted">
                        <X size={14} strokeWidth={1.5} aria-hidden="true" /> All 30 days
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-x-8 gap-y-6 p-5">
                {/* Per console */}
                <div className="min-w-0">
                    <h3 className="text-ds-label font-semibold text-fg mb-2">Per console</h3>
                    {view.byConsole.length === 0 ? (
                        <p className="text-ds-label font-normal text-fg-muted">{day ? 'No clicks that day.' : 'No clicks yet.'}</p>
                    ) : (
                        <table className="w-full text-ds-label font-normal">
                            <thead>
                                <tr className="text-ds-caption text-fg-muted text-left">
                                    <th className="font-normal py-1.5">Console</th>
                                    {shops.map(s => <th key={s} className="font-normal py-1.5 text-right w-24">{s}</th>)}
                                    <th className="font-normal py-1.5 text-right w-16">Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {consoles.map(c => (
                                    <tr key={c.slug ?? c.name} className="border-t border-line">
                                        <td className="py-2 pr-3 truncate max-w-0 w-full">
                                            {c.slug
                                                ? <Link href={`/admin/consoles/${c.slug}`} className="text-fg hover:text-page-2">{c.name}</Link>
                                                : <span className="text-fg-muted">{c.name}</span>}
                                        </td>
                                        {shops.map(s => <td key={s} className="py-2 text-right font-mono tabular-nums text-fg-secondary">{c.byShop[s] ?? '·'}</td>)}
                                        <td className="py-2 text-right font-mono tabular-nums text-fg">{c.total}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                    {view.byConsole.length > 10 && (
                        <button type="button" onClick={() => setShowAll(v => !v)} className="mt-2 text-ds-caption text-fg-secondary hover:text-fg">
                            {showAll ? 'Show top 10' : `Show all ${view.byConsole.length}`}
                        </button>
                    )}
                </div>

                {/* Per button */}
                <div className="min-w-0">
                    <h3 className="text-ds-label font-semibold text-fg mb-2">Per button</h3>
                    {view.byButton.length === 0 ? (
                        <p className="text-ds-label font-normal text-fg-muted">{day ? 'No clicks that day.' : 'No clicks yet.'}</p>
                    ) : (
                        <ul>
                            {view.byButton.map(b => (
                                <li key={b.button} className="grid grid-cols-[minmax(0,1fr)_40px] gap-3 items-center py-1.5">
                                    <span className="min-w-0">
                                        <span className="block truncate text-ds-label font-normal text-fg-secondary" title={b.button}>{b.button}</span>
                                        <span className="block h-1.5 mt-1 bg-surface-raised">
                                            <span className="block h-full bg-page" style={{ width: `${(b.count / btnMax) * 100}%` }} />
                                        </span>
                                    </span>
                                    <span className="text-right font-mono text-ds-caption text-fg tabular-nums">{b.count}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                    <p className="mt-3 text-ds-caption text-fg-muted">Clicks before 2 December have no button or console name saved, so some show as older clicks.</p>
                </div>
            </div>

            {day && dayList.length > 0 && (
                <div className="border-t border-line p-5">
                    <h3 className="text-ds-label font-semibold text-fg mb-2">Each click that day</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[560px] text-ds-label font-normal">
                            <thead>
                                <tr className="text-ds-caption text-fg-muted text-left">
                                    <th className="font-normal py-1.5 w-16">Time</th>
                                    <th className="font-normal py-1.5">Console</th>
                                    <th className="font-normal py-1.5">Shop</th>
                                    <th className="font-normal py-1.5">Button</th>
                                    <th className="font-normal py-1.5">From page</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dayList.map((c, i) => (
                                    <tr key={`${c.at}-${i}`} className="border-t border-line align-top">
                                        <td className="py-2 pr-3 font-mono tabular-nums text-fg-secondary" suppressHydrationWarning>{fmtTime(c.at)}</td>
                                        <td className="py-2 pr-3">
                                            {c.slug
                                                ? <Link href={`/admin/consoles/${c.slug}`} className="text-fg hover:text-page-2">{c.name}</Link>
                                                : <span className="text-fg-muted">{c.name}</span>}
                                        </td>
                                        <td className="py-2 pr-3 text-fg-secondary whitespace-nowrap">
                                            <span className="inline-block w-2 h-2 mr-1.5" style={{ background: colour(c.shop) }} aria-hidden="true" />{c.shop}
                                        </td>
                                        <td className="py-2 pr-3 text-fg-secondary">{c.button}</td>
                                        <td className="py-2 font-mono text-ds-caption text-fg-muted break-all">
                                            <a href={c.from} target="_blank" rel="noreferrer" className="hover:text-fg">{c.from}</a>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <p className="mt-3 text-ds-caption text-fg-muted">Days are counted in UTC, so a day starts at 2 am Bucharest time. Times are in your own time.</p>
                </div>
            )}
        </section>
    );
}
