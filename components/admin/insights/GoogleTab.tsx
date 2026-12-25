'use client';

import Link from '../shell/AdminLink';
import { BarList, Panel, Quiet, StatRow, StatTile } from '../kit/stats';
import { Goal, Meter } from '../kit/charts';
import { ROW, TD, TDN, TableBox, Th, Thumb } from '../kit/table';
import { GOALS, num } from '../../../lib/admin/stats';
import type { TabProps } from './shared';

const dayMonth = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

/** The newest Search Console report. Its key stays on the owner's Mac, so it is refilled by hand when they ask for a Google report. */
export default function GoogleTab({ stats, popular }: TabProps) {
    const g = stats.google;
    if (!g) return <p className="border border-line bg-surface-card p-5 text-ds-label font-normal text-fg-muted">No Google report saved yet. Ask Claude for one and it shows here.</p>;
    const names = new Map([...stats.written.map(w => [w.path, w.title] as const), ...popular.map(r => [`/consoles/${r.c.slug}`, r.name] as const)]);
    const most = Math.max(1, ...g.pages.map(p => p.shown));
    const missing = [...g.missing.unknown, ...g.missing.thin, ...g.missing.waiting];
    const out = popular.filter(r => missing.includes(r.c.slug)).sort((a, b) => b.v30 - a.v30 || b.all - a.all);
    return (
        <>
            <StatRow cols={5}>
                <StatTile label="Clicks from Google" value={num(g.clicks)} sub={`4 weeks${g.beforeLabel ? `. ${g.beforeLabel}` : ''}`} />
                <StatTile label="Times shown" value={num(g.shown)} sub="Your pages in search results" />
                <StatTile label="Share clicked" value={`${((g.clicks / Math.max(1, g.shown)) * 100).toFixed(2)}%`} sub="Clicks for every 100 times shown" />
                <StatTile label="Average position" value={g.position.toFixed(1)} sub="Page one ends at 10" />
                <StatTile label="Pages in Google" value={`${g.inGoogle} of ${g.checked}`}
                    sub={g.inGoogleBefore != null && g.inGoogleBeforeOn ? <span className={g.inGoogle > g.inGoogleBefore ? 'text-status-success' : ''}>{g.inGoogleBefore} on {dayMonth(g.inGoogleBeforeOn)}</span> : undefined} />
            </StatRow>
            <p className="my-4 text-ds-label font-normal text-fg-secondary">
                From {dayMonth(g.from)} to {dayMonth(g.to)}. Last updated {dayMonth(g.madeOn)}. This tab refreshes when you ask Claude for a Google report, so it has its own dates.
            </p>
            <div className="grid grid-cols-1 lg:grid-cols-6 gap-4">
                <Panel title="Pages Google shows the most" className="lg:col-span-4" flush>
                    <TableBox minWidth={520}>
                        <thead><tr><Th>Page</Th><Th right>Shown</Th><Th right>Clicks</Th><Th right>Clicked</Th><Th right>Position</Th></tr></thead>
                        <tbody>
                            {g.pages.map(p => (
                                <tr key={p.path} className={ROW}>
                                    <td className={TD}>
                                        <a href={p.path} target="_blank" rel="noreferrer" className="text-ds-body text-fg hover:text-page-2">{names.get(p.path) ?? p.path}</a>
                                        <Meter share={(p.shown / most) * 100} className="h-1 mt-1.5" />
                                    </td>
                                    <td className={`${TDN} text-fg`}>{num(p.shown)}</td>
                                    <td className={`${TDN} text-fg`}>{num(Math.round((p.shown * p.rate) / 100))}</td>
                                    <td className={`${TDN} text-fg-secondary`}>{p.rate.toFixed(2)}%</td>
                                    <td className={`${TDN} text-fg-secondary`}>{p.position.toFixed(1)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </TableBox>
                </Panel>
                <Panel title="Clicks by month" className="lg:col-span-2">
                    <BarList rows={g.months} empty="None." />
                    <ul className="mt-7"><Goal label={`Goal: ${GOALS.googleClicks} clicks in 4 weeks`} now={g.clicks} target={GOALS.googleClicks} /></ul>
                </Panel>
                <Panel title="Popular here, but not in Google" action="Visitors, 30 days" className="lg:col-span-3"
                    note={`${missing.length} console pages were missing from Google on ${dayMonth(g.madeOn)}. Google read ${g.missing.thin.length} of them and left them out as too thin, so your own words help most there.`}>
                    {out.length ? (
                        <ul className="flex flex-col gap-3">
                            {out.slice(0, 10).map(r => (
                                <li key={r.c.id} className="flex items-center gap-3 text-ds-label font-normal">
                                    <Thumb src={r.c.image} size={32} />
                                    <Link href={`/admin/consoles/${r.c.slug}`} className="min-w-0 flex-1 truncate text-fg hover:text-page-2">{r.name}</Link>
                                    {g.missing.thin.includes(r.c.slug) && <span className="text-ds-caption text-status-warning">Too thin</span>}
                                    <span className="font-mono text-ds-caption tabular-nums text-fg-secondary">{num(r.v30)}</span>
                                </li>
                            ))}
                        </ul>
                    ) : <Quiet>Every live console page is in Google.</Quiet>}
                </Panel>
                <div className="lg:col-span-3 grid gap-4 content-start">
                    <Panel title="Pages in Google" action={`${g.checked} pages, checked ${dayMonth(g.madeOn)}`}><BarList rows={g.index} empty="None." /></Panel>
                    <Panel title="Comparisons people search for">
                        <BarList rows={g.versus.pairs} empty="None." />
                        <p className="mt-4 text-ds-caption text-fg-muted">Times shown in Google. In all, {num(g.versus.searches)} different “vs” searches showed the site {num(g.versus.shown)} times and brought {num(g.versus.clicks)} clicks.</p>
                    </Panel>
                </div>
            </div>
        </>
    );
}
