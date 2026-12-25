'use client';

import Link from '../shell/AdminLink';
import PopularConsoles from '../PopularConsoles';
import { Panel, PanelLink, Quiet } from '../kit/stats';
import { Thumb } from '../kit/table';
import { lacksLink, num, type PopularRow } from '../../../lib/admin/stats';
import type { TabProps } from './shared';

function Movers({ rows, empty }: { rows: PopularRow[]; empty: string }) {
    if (!rows.length) return <Quiet>{empty}</Quiet>;
    return (
        <ul className="-my-2 divide-y divide-line">
            {rows.map(r => {
                const d = r.v7 - r.before7;
                return (
                    <li key={r.c.id} className="flex items-center justify-between gap-3 py-2.5 text-ds-label font-normal">
                        <Link href={`/admin/consoles/${r.c.slug}`} className="min-w-0 truncate text-fg hover:text-page-2">{r.name}</Link>
                        <span className="font-mono text-ds-caption tabular-nums whitespace-nowrap text-fg-muted">
                            {r.before7} to {r.v7} <span className={`ml-2 ${d > 0 ? 'text-status-success' : 'text-status-error'}`}>{d > 0 ? '+' : '−'}{Math.abs(d)}</span>
                        </span>
                    </li>
                );
            })}
        </ul>
    );
}

export default function ConsolesTab({ popular, dates, stats }: TabProps) {
    const { range, words, day } = dates;
    // Three visitors either way is noise at this size.
    const moved = popular.filter(r => !r.fresh && Math.abs(r.v7 - r.before7) >= 3);
    const up = moved.filter(r => r.v7 > r.before7).sort((a, b) => (b.v7 - b.before7) - (a.v7 - a.before7)).slice(0, 6);
    const down = moved.filter(r => r.v7 < r.before7).sort((a, b) => (a.v7 - a.before7) - (b.v7 - b.before7)).slice(0, 6);
    const noLink = popular.filter(r => lacksLink(r.c)).sort((a, b) => b.shown - a.shown || b.all - a.all);
    const picked = day || range.kind === 'pick' ? words : null;
    return (
        <div className="grid grid-cols-1 lg:grid-cols-6 gap-4">
            <Panel title="Most popular consoles" action="Visitors to each console page" className="lg:col-span-6" flush>
                <PopularConsoles rows={popular} first={range.kind === '30' ? 'v30' : range.kind === 'all' ? 'all' : 'v7'} picked={picked} start={15} hasVisitors={!!stats.traffic?.pages.length} />
                <p className="px-5 py-3 border-t border-line text-ds-caption text-fg-muted">
                    Click a column to sort by it. The arrow is the change in place since the week before. All time starts on 22 November for visitors and 1 December for buy clicks.
                </p>
            </Panel>
            <Panel title="Climbing" className="lg:col-span-2" note="Last 7 days against the 7 before.">
                <Movers rows={up} empty="Nothing is climbing fast this week." />
            </Panel>
            <Panel title="Slowing down" className="lg:col-span-2" note="Last 7 days against the 7 before.">
                <Movers rows={down} empty="Nothing is dropping this week." />
            </Panel>
            <Panel title="Visited, but no direct shop link" className="lg:col-span-2" action={noLink.length ? <PanelLink href="/admin/report?show=link">All {noLink.length}</PanelLink> : undefined}
                note="Their button only opens an Amazon search. Add a real link to these first.">
                {noLink.length ? (
                    <ul className="flex flex-col gap-3">
                        {noLink.slice(0, 6).map(r => (
                            <li key={r.c.id} className="flex items-center gap-3 text-ds-label font-normal">
                                <Thumb src={r.c.image} size={32} />
                                <Link href={`/admin/consoles/${r.c.slug}`} className="min-w-0 flex-1 truncate text-fg hover:text-page-2">{r.name}</Link>
                                <span className="font-mono text-ds-caption tabular-nums text-fg-secondary">{num(r.shown)}</span>
                            </li>
                        ))}
                    </ul>
                ) : <Quiet>Every console that needs one has a shop link.</Quiet>}
            </Panel>
        </div>
    );
}
