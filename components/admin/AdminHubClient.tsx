'use client';

import { useMemo, useState } from 'react';
import Link from './shell/AdminLink';
import type { HubLists } from '../../app/actions/admin-hub';
import { AdminPage, AdminTitle, mainBtn, outlineBtn } from './shell/ui';
import { BarList, Delta, Panel, PanelLink, Quiet, StatRow, StatTile, chipClass } from './kit/stats';
import { DayChart, Goal, TrendLine, type DayRow } from './kit/charts';
import { RangeChips, RangeNote, counted, useDates, type RangeStart } from './kit/range';
import TrafficNote from './kit/traffic';
import JumpBox, { type JumpItem } from './hub/JumpBox';
import ToDo from './hub/ToDo';
import PopularConsoles from './PopularConsoles';
import { CLICKS_SINCE, shopColour } from './insights/shared';
import { COUNTING_SINCE, addDays, makeRange, monthName, rangeBefore, shortDay } from '../../lib/admin/ranges';
import {
    DEVICE, GOALS, chartDays, fullName, inRange, minutes, num, openedPerDay, pageTitles, pct, popularConsoles, siteVisits, sourcesIn, topOf, usd, writtenRows,
    type AdminStats, type CatalogueRow, type Click,
} from '../../lib/admin/stats';

type Line = 'visitors' | 'clicks' | 'opened';
const LINES: [Line, string][] = [['visitors', 'Visitors'], ['clicks', 'Buy clicks'], ['opened', 'Article opens']];

/** "09:18" today, "Thu 22:55" this week, "12 Dec" before that. In Bucharest time. */
function when(iso: string, today: string): string {
    const at = (o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString('en-GB', { ...o, timeZone: 'Europe/Bucharest' });
    const time = at({ hour: '2-digit', minute: '2-digit' }), day = iso.slice(0, 10);
    return day === today ? time : day >= addDays(today, -6) ? `${at({ weekday: 'short' })} ${time}` : at({ day: 'numeric', month: 'short' });
}

/** "Phone, from its console page". */
function cameFrom(c: Click, titles: Map<string, string>): string {
    const page = c.from.split('?')[0];
    const from = c.via === 'finder' || page.startsWith('/finder') ? 'after the Finder'
        : page === `/consoles/${c.slug}` ? 'from its console page'
            : page.startsWith('/arena') ? 'from VS'
                : `from ${titles.get(page) ?? page}`;
    return `${c.device ? `${DEVICE[c.device] ?? c.device}, ` : ''}${from}`;
}

/**
 * The admin home (owner, 2026-12-25): the to-do list first, then how the site is doing. Every
 * number leads to the page that explains it.
 */
export default function AdminHubClient({ stats, consoles, lists, date, start }: {
    stats: AdminStats; consoles: CatalogueRow[]; lists: HubLists; date: string; start: RangeStart;
}) {
    const dates = useDates(stats.today, start);
    const { range, shown, before, what, words, day, today, pickDay } = dates;
    const { traffic, google } = stats;
    const [line, setLine] = useState<Line>('visitors');

    const jump = useMemo<JumpItem[]>(() => [
        ...consoles.map(c => ({ kind: 'console' as const, name: fullName(c), slug: c.slug, note: c.status === 'published' ? 'Live' : c.status === 'review' ? 'In review' : c.status === 'archived' ? 'Archived' : 'Draft' })),
        ...lists.brands.map(b => ({ kind: 'brand' as const, name: b.name, slug: b.slug, note: 'Brand' })),
    ], [consoles, lists.brands]);
    const popular = useMemo(() => popularConsoles(consoles, stats, shown), [consoles, stats, shown]);
    const titles = useMemo(() => pageTitles(stats, consoles), [stats, consoles]);
    const cmp = counted(before, COUNTING_SINCE);
    const written = useMemo(() => writtenRows(stats, shown, cmp), [stats, shown, cmp]);

    /* One row a day for the tiles' little lines and the big chart. */
    const daily = useMemo(() => {
        const visits = new Map((traffic?.days ?? []).map(d => [d.day, d.visits]));
        const clicks = new Map<string, number>();
        for (const c of stats.clicks) clicks.set(c.day, (clicks.get(c.day) ?? 0) + 1);
        const of = (days: string[]) => openedPerDay(stats, days).map(o => ({ ...o, visitors: visits.get(o.day) ?? 0, clicks: clicks.get(o.day) ?? 0 }));
        const earlier = rangeBefore(range);
        return { now: of(chartDays(range)), before: counted(earlier, COUNTING_SINCE) && earlier ? of(chartDays(earlier)) : null };
    }, [traffic, stats, range]);
    const canCompare = daily.before && (line !== 'clicks' || (rangeBefore(range)?.from ?? '') >= CLICKS_SINCE);
    const chart: DayRow[] = daily.now.map((d, i) => ({ day: d.day, [line]: d[line], before: canCompare ? daily.before![i]?.[line] ?? null : null }));

    const visitors = siteVisits(traffic, shown), clicks = inRange(stats.clicks, shown).length;
    const opened = written.reduce((a, w) => a + w.opened, 0), openedBefore = written.reduce((a, w) => a + w.openedBefore, 0);
    const days = daily.now.filter(d => d.day >= shown.from && d.day <= shown.to);
    const done = days.reduce((a, d) => a + d.done, 0), followed = written.reduce((a, w) => a + w.opens, 0);
    const readSince = stats.reading.find(r => r.opens)?.day;
    const month = today.slice(0, 7);
    const earned = (shop: string) => stats.earnings.find(e => e.month === month && e.shop === shop)?.amount;
    const amazon = earned('amazon'), ali = earned('aliexpress');
    const live = consoles.filter(c => c.status === 'published');
    const spark = (k: 'visitors' | 'clicks' | 'opened' | 'done', label: string) =>
        <TrendLine values={daily.now.map(d => d[k])} label={label} fill className="h-7 w-full" />;
    const picked = day || range.kind === 'pick' ? words : null;
    const hasVisitors = !!traffic?.pages.length;

    return (
        <AdminPage>
            <AdminTitle sub={date} actions={
                <>
                    <JumpBox items={jump} />
                    <Link href="/admin/consoles?new=1" className={mainBtn}>New console</Link>
                    <Link href="/admin/fabricators?new=1" className={outlineBtn}>New brand</Link>
                </>
            }>Hub</AdminTitle>

            <ToDo consoles={consoles} popular={popular} newReports={lists.newReports} today={today} hasVisitors={hasVisitors} />

            <div className="mt-10 mb-3 flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-pixel text-ds-title text-fg">How the site is doing</h2>
                <RangeChips dates={dates} />
            </div>
            <RangeNote dates={dates} />
            <StatRow cols={6}>
                <StatTile label="Visitors" href="/admin/insights" value={traffic ? num(visitors) : '–'}
                    sub={traffic && <Delta now={visitors} before={cmp ? siteVisits(traffic, cmp) : null} what={what} />} foot={spark('visitors', 'Visitors per day')} />
                <StatTile label="Buy clicks" href="/admin/insights?tab=money" value={num(clicks)}
                    sub={<Delta now={clicks} before={counted(before, CLICKS_SINCE) ? inRange(stats.clicks, before).length : null} what={what} />} foot={spark('clicks', 'Buy clicks per day')} />
                <StatTile label="Article opens" href="/admin/insights?tab=articles" value={num(opened)}
                    sub={<Delta now={opened} before={cmp ? openedBefore : null} what={what} />} foot={spark('opened', 'Article opens per day')} />
                <StatTile label="Read to the end" href="/admin/insights?tab=articles" value={readSince ? num(done) : '–'}
                    sub={readSince ? `${pct(done, followed)}% of readers. Counted since ${shortDay(readSince)}.` : 'Counting starts when this goes live'} foot={readSince && spark('done', 'Finished readings per day')} />
                <StatTile label={`Earned in ${monthName(month)}`} href="/admin/insights?tab=money" value={usd((amazon ?? 0) + (ali ?? 0))}
                    sub={`${amazon == null ? 'Amazon not typed in yet' : `Amazon ${usd(amazon)}`}, ${ali == null ? 'AliExpress not typed in yet' : `AliExpress ${usd(ali)}`}`} />
                <StatTile label="Clicks from Google" href="/admin/insights?tab=google" value={google ? num(google.clicks) : '–'}
                    sub={google ? `4 weeks, ${shortDay(google.from)} to ${shortDay(google.to)}. Goal: ${num(GOALS.googleClicks)}` : 'No Google report yet'} />
            </StatRow>

            <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
                <Panel title="Day by day" className="lg:col-span-2" action={
                    <span className="flex flex-wrap gap-1.5" role="group" aria-label="What the chart shows">
                        {LINES.map(([k, l]) => <button key={k} type="button" aria-pressed={line === k} onClick={() => setLine(k)} className={chipClass(line === k)}>{l}</button>)}
                    </span>
                }>
                    <DayChart key={line} rows={chart} series={[{ key: line, name: LINES.find(x => x[0] === line)![1], colour: 'var(--page)' }]} selected={day} onPick={pickDay} today={today}
                        label={`${LINES.find(x => x[0] === line)![1]} per day`} height={250} />
                    {canCompare && <p className="mt-3 text-ds-caption text-fg-muted">The grey line is {what === 'the day before' ? 'the period before' : what}.</p>}
                </Panel>
                <Panel title="Goals">
                    <ul className="flex flex-col gap-6">
                        <Goal label="Visitors a month" now={traffic ? siteVisits(traffic, makeRange('30', today)) : null} target={GOALS.visitorsAMonth} note="Last 30 days" />
                        <Goal label="Consoles live" now={live.length} target={GOALS.consolesLive} />
                        <Goal label="Consoles checked by hand" now={live.filter(c => c.checkedAt).length} target={GOALS.consolesChecked} />
                        <Goal label="Clicks from Google, 4 weeks" now={google?.clicks ?? null} target={GOALS.googleClicks} />
                    </ul>
                </Panel>

                <Panel title="Most popular consoles" className="lg:col-span-2" flush action={<PanelLink href="/admin/insights?tab=consoles">All consoles</PanelLink>}>
                    <PopularConsoles rows={popular} first={range.kind === '30' ? 'v30' : range.kind === 'all' ? 'all' : 'v7'} picked={picked} hasVisitors={hasVisitors} />
                </Panel>
                <Panel title="Latest buy clicks" flush action={<PanelLink href="/admin/insights?tab=money">Money</PanelLink>}>
                    {stats.clicks.length ? (
                        <ul>
                            {stats.clicks.slice(0, 9).map((c, i) => (
                                <li key={`${c.at}${i}`} className="px-5 py-2.5 border-t border-line first:border-t-0">
                                    <span className="flex items-baseline justify-between gap-3">
                                        {c.slug ? <Link href={`/admin/consoles/${c.slug}`} className="min-w-0 truncate text-ds-body text-fg hover:text-page-2">{c.name}</Link> : <span className="min-w-0 truncate text-ds-body text-fg-secondary">{c.name}</span>}
                                        <span className="shrink-0 text-ds-caption tabular-nums text-fg-muted">{when(c.at, today)}</span>
                                    </span>
                                    <span className="flex items-center gap-2 text-ds-caption text-fg-muted">
                                        <span className="shrink-0 w-2 h-2" style={{ background: shopColour(c.shop) }} aria-hidden="true" />
                                        <span className="truncate">{c.shop}. {cameFrom(c, titles)}</span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : <div className="p-5"><Quiet>No buy clicks yet.</Quiet></div>}
                </Panel>
            </div>
            <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Panel title="Most opened articles" action={<PanelLink href="/admin/insights?tab=articles">All articles</PanelLink>}>
                    <BarList rows={written.filter(w => w.opened).slice(0, 6).map(w => [w.title, w.opened])} empty="No article opened in these dates."
                        href={t => { const w = written.find(x => x.title === t); return w && `/admin/insights?tab=articles&page=${encodeURIComponent(w.path)}`; }}
                        note={t => {
                            const w = written.find(x => x.title === t);
                            return w?.opens ? <span className="block mt-1.5 text-ds-caption text-fg-muted">{pct(w.done, w.opens)}% finished it{w.timed ? `, ${minutes(w.secs / w.timed)} on average` : ''}</span> : null;
                        }} />
                </Panel>
                <Panel title="Where visitors come from" action={words}>
                    <BarList rows={topOf(sourcesIn(traffic, shown), 6)} empty="No visitor numbers in these dates." />
                </Panel>
            </div>
            <TrafficNote traffic={traffic} className="mt-6" />
        </AdminPage>
    );
}
