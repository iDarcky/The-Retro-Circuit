'use client';

import { useMemo, useState } from 'react';
import AwardsInsights from '../AwardsInsights';
import { BarList, Delta, Panel, Quiet, StatRow, StatTile, chipClass } from '../kit/stats';
import { DayChart, Legend, Meter, ReadingCurve, type DayRow } from '../kit/charts';
import { ROW, TD, TDN, TableBox, Th } from '../kit/table';
import { counted } from '../kit/range';
import { COUNTING_SINCE, shortDay } from '../../../lib/admin/ranges';
import { chartDays, inRange, minutes, num, openedPerDay, pct, writtenRows, type WrittenKind } from '../../../lib/admin/stats';
import { GREY, type TabProps } from './shared';

const KINDS: [WrittenKind | 'all', string][] = [['all', 'All'], ['article', 'Articles'], ['guide', 'Buying guides'], ['awards', 'Awards']];

export default function ArticlesTab({ stats, extras, dates, start }: TabProps & { start?: string }) {
    const { range, shown, before, what, words, day, today, pickDay } = dates;
    const [kind, setKind] = useState<WrittenKind | 'all'>('all');
    const [picked, setPicked] = useState<string | null>(start ?? null);

    const cmp = counted(before, COUNTING_SINCE);
    const all = useMemo(() => writtenRows(stats, shown, cmp), [stats, shown, cmp]);
    const rows = all.filter(r => kind === 'all' || r.kind === kind);
    const cur = rows.find(r => r.path === picked) ?? rows[0];

    // Reading further than the headline is only counted by our own `read` events.
    const since = stats.reading.find(r => !r.path.startsWith('/awards/'))?.day ?? null;
    const opened = all.reduce((a, r) => a + r.opened, 0), openedBefore = all.reduce((a, r) => a + r.openedBefore, 0);
    const reads = all.reduce((a, r) => a + r.opens, 0), done = all.reduce((a, r) => a + r.done, 0);
    const secs = all.reduce((a, r) => a + r.secs, 0), timed = all.reduce((a, r) => a + r.timed, 0);
    const doneBefore = counted(before, since);
    const buys = all.reduce((a, r) => a + r.buys, 0);

    const chart = useMemo<DayRow[]>(() => openedPerDay(stats, chartDays(range)).map(d => ({ day: d.day, done: d.done, rest: d.opened - d.done })), [stats, range]);
    const awards = useMemo(() => ({ events: inRange(extras.events, shown).filter(e => e.name === 'awards'), clicks: inRange(stats.clicks, shown) }), [extras.events, stats.clicks, shown]);

    return (
        <>
            <StatRow cols={5}>
                <StatTile label="Opened" value={num(opened)} sub={<Delta now={opened} before={cmp ? openedBefore : null} what={what} />} />
                <StatTile label="Read to the end" value={reads ? num(done) : '–'}
                    sub={reads ? <Delta now={done} before={doneBefore ? all.reduce((a, r) => a + stats.reading.filter(x => x.path === r.path && x.day >= doneBefore.from && x.day <= doneBefore.to).reduce((b, x) => b + x.done, 0), 0) : null} what={what} /> : 'Nobody counted yet'} />
                <StatTile label="Finish rate" value={reads ? `${pct(done, reads)}%` : '–'} sub="Of the openings we could follow" />
                <StatTile label="Average time" value={timed ? minutes(secs / timed) : '–'} sub="Only while the tab is in view" />
                <StatTile label="Buy clicks from articles" value={num(buys)} sub="Pressed on the article itself" />
            </StatRow>
            {!since && (
                <p className="mt-4 border border-line bg-surface-card px-5 py-3 text-ds-label font-normal text-fg-secondary">
                    Openings are counted since 22 November. Halfway, finished and time are new: they fill in from the day this admin goes live.
                </p>
            )}
            <div className="mt-4 grid grid-cols-1 xl:grid-cols-[minmax(0,2fr)_minmax(340px,1fr)] gap-4 items-start">
                <Panel title="Article opens per day" className="xl:col-span-2"
                    action={<Legend items={[{ name: 'Finished', colour: 'var(--page)' }, { name: 'Opened, not finished', colour: GREY }]} />}>
                    <DayChart rows={chart} kind="bars" height={210} selected={day} onPick={pickDay} today={today} label="Article opens per day"
                        series={[{ key: 'done', name: 'Finished', colour: 'var(--page)' }, { key: 'rest', name: 'Opened, not finished', colour: GREY }]} />
                </Panel>
                <Panel title="Every article and guide" flush action={
                    <span className="flex flex-wrap gap-1.5">
                        {KINDS.map(([k, l]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={chipClass(kind === k)}>{l}</button>)}
                    </span>}>
                    <TableBox minWidth={640}>
                        <thead>
                            <tr><Th>Title</Th><Th right>Opened</Th><Th right>Halfway</Th><Th>Finished</Th><Th right>Time</Th><Th right>Buy clicks</Th></tr>
                        </thead>
                        <tbody>
                            {rows.map(r => (
                                <tr key={r.path} className={`${ROW} ${r.path === cur?.path ? 'bg-surface-raised' : ''}`}>
                                    <td className={TD}>
                                        <button type="button" aria-pressed={r.path === cur?.path} onClick={() => setPicked(r.path)} className="text-left text-ds-body text-fg hover:text-page-2">
                                            {r.title}<span className="block text-ds-caption text-fg-muted">{r.label}</span>
                                        </button>
                                    </td>
                                    <td className={`${TDN} text-fg`}>{num(r.opened)}</td>
                                    <td className={`${TDN} text-fg-secondary`}>{r.opens ? `${pct(r.half, r.opens)}%` : '·'}</td>
                                    <td className={TD}>
                                        {r.opens ? (
                                            <span className="flex items-center gap-3">
                                                <span className="w-9 font-mono text-ds-caption tabular-nums text-fg">{pct(r.done, r.opens)}%</span>
                                                <Meter share={pct(r.done, r.opens)} className="h-1.5 w-20" />
                                            </span>
                                        ) : <span className="text-fg-muted">·</span>}
                                    </td>
                                    <td className={`${TDN} text-fg-secondary whitespace-nowrap`}>{r.timed ? minutes(r.secs / r.timed) : '·'}</td>
                                    <td className={`${TDN} text-fg-secondary`}>{r.buys || '·'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </TableBox>
                </Panel>
                {cur && (
                    <Panel title={cur.title} action={cur.label} className="xl:sticky xl:top-4">
                        {cur.opens ? (
                            <>
                                <ReadingCurve curve={cur.curve} />
                                <p className="mt-4 text-ds-label font-normal text-fg-secondary">
                                    {num(cur.opened)} opened it {words === 'since 22 November' ? words : `(${words})`}. {pct(cur.half, cur.opens)}% got halfway, {pct(cur.done, cur.opens)}% finished{cur.timed ? `, ${minutes(cur.secs / cur.timed)} on average` : ''}.
                                </p>
                                {cur.kind !== 'awards' && (
                                    <>
                                        <h3 className="mt-6 mb-3 text-ds-label font-semibold text-fg">What they did next</h3>
                                        <BarList rows={cur.next} empty="Nothing counted yet." />
                                    </>
                                )}
                            </>
                        ) : (
                            <Quiet>
                                {num(cur.opened)} opened it {words === 'since 22 November' ? words : `(${words})`}. {since ? `Nobody we could follow in these dates. Counting how far people read began on ${shortDay(since)}.` : 'How far they read shows here once this admin is live.'}
                            </Quiet>
                        )}
                        <p className="mt-5"><a href={cur.path} target="_blank" rel="noreferrer" className="text-ds-label font-normal text-fg-secondary hover:text-fg">Open the page ↗</a></p>
                    </Panel>
                )}
            </div>
            {(kind === 'all' || kind === 'awards') && (
                <section className="mt-10">
                    <h2 className="font-pixel text-[14px] leading-relaxed text-fg">Awards page</h2>
                    <p className="mt-1 mb-4 text-ds-label font-normal text-fg-secondary">Who opens the Golden D-Pad Awards, how far they scroll and what they press.</p>
                    <AwardsInsights events={awards.events} clicks={awards.clicks} />
                </section>
            )}
        </>
    );
}
