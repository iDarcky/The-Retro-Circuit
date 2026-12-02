'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { HubClicks as Clicks } from '../../app/actions/admin-hub';

/**
 * Buy clicks over the last 30 days: a daily chart split by shop, then clicks per console
 * (with a column per shop) and per button. Each click is a visitor leaving for a shop.
 */

const SHOP_COLOURS: Record<string, string> = { Amazon: '#ff9900', AliExpress: '#e62e04' };
const OTHER = '#a1a1aa';
export const colour = (s: string) => SHOP_COLOURS[s] ?? OTHER;

export const shopsOf = (clicks: Clicks) => Array.from(new Set(clicks.daily.flatMap(d => Object.keys(d.byShop))))
    .sort((a, b) => (SHOP_COLOURS[b] ? 1 : 0) - (SHOP_COLOURS[a] ? 1 : 0));
const fmtDay = (d: string) => d ? new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '';

/** The 30-day chart: one column per day, stacked by shop. */
export function DailyClicks({ clicks, height = 'h-32' }: { clicks: Clicks; height?: string }) {
    const shops = shopsOf(clicks);
    const dayTotal = (d: Clicks['daily'][number]) => Object.values(d.byShop).reduce((a, b) => a + b, 0);
    const max = Math.max(1, ...clicks.daily.map(dayTotal));
    return (
        <div>
            <div className={`flex items-end gap-[3px] ${height}`} role="img"
                aria-label={`Daily buy clicks over 30 days, highest day ${clicks.monthTotal ? max : 0}`}>
                {clicks.daily.map(d => {
                    const total = dayTotal(d);
                    return (
                        <div key={d.day} className="relative flex-1 h-full flex flex-col justify-end"
                            title={`${fmtDay(d.day)}: ${total} click${total === 1 ? '' : 's'}${total ? ` (${Object.entries(d.byShop).map(([s, n]) => `${s} ${n}`).join(', ')})` : ''}`}>
                            {total === 0
                                ? <span className="block h-px bg-line-strong" />
                                : shops.filter(s => d.byShop[s]).map(s => (
                                    <span key={s} className="block w-full" style={{ height: `${(d.byShop[s] / max) * 100}%`, background: colour(s) }} />
                                ))}
                        </div>
                    );
                })}
            </div>
            <div className="flex justify-between mt-2 font-mono text-ds-caption text-fg-muted">
                <span>{fmtDay(clicks.daily[0]?.day ?? '')}</span>
                <span>highest day: {clicks.monthTotal ? max : 0}</span>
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

export default function HubClicks({ clicks }: { clicks: Clicks }) {
    const [showAll, setShowAll] = useState(false);
    const shops = shopsOf(clicks);
    const consoles = showAll ? clicks.byConsole : clicks.byConsole.slice(0, 10);
    const btnMax = Math.max(1, ...clicks.byButton.map(b => b.count));

    return (
        <section className="mt-4 border border-line bg-surface-card" aria-labelledby="hub-clicks">
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-5 h-14 border-b border-line">
                <h2 id="hub-clicks" className="self-center text-ds-body-lg font-semibold">Buy clicks, last 30 days</h2>
                <span className="self-center font-mono text-ds-caption text-fg-muted tabular-nums">{clicks.monthTotal} in total</span>
                <span className="self-center ml-auto"><ShopLegend clicks={clicks} /></span>
            </div>

            <div className="px-5 pt-5"><DailyClicks clicks={clicks} /></div>

            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-x-8 gap-y-6 p-5">
                {/* Per console */}
                <div className="min-w-0">
                    <h3 className="text-ds-label font-semibold text-fg mb-2">Per console</h3>
                    {clicks.byConsole.length === 0 ? (
                        <p className="text-ds-label font-normal text-fg-muted">No clicks yet.</p>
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
                    {clicks.byConsole.length > 10 && (
                        <button type="button" onClick={() => setShowAll(v => !v)} className="mt-2 text-ds-caption text-fg-secondary hover:text-fg">
                            {showAll ? 'Show top 10' : `Show all ${clicks.byConsole.length}`}
                        </button>
                    )}
                </div>

                {/* Per button */}
                <div className="min-w-0">
                    <h3 className="text-ds-label font-semibold text-fg mb-2">Per button</h3>
                    {clicks.byButton.length === 0 ? (
                        <p className="text-ds-label font-normal text-fg-muted">No clicks yet.</p>
                    ) : (
                        <ul>
                            {clicks.byButton.map(b => (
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
        </section>
    );
}
