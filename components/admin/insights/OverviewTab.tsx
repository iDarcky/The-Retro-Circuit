'use client';

import { useMemo } from 'react';
import { BarList, Delta, Panel, Quiet, StatRow, StatTile } from '../kit/stats';
import { DayChart, HourMap, Legend, SplitBar, TrendLine, type DayRow } from '../kit/charts';
import { counted } from '../kit/range';
import { COUNTING_SINCE, addDays, daysBetween, shortDay } from '../../../lib/admin/ranges';
import { DEVICE, addTo, chartDays, inRange, num, openedIn, openedPerDay, pageTitles, pct, siteVisits, sourcesIn, topOf } from '../../../lib/admin/stats';
import { CLICKS_SINCE, type TabProps } from './shared';

export default function OverviewTab({ stats, consoles, dates }: TabProps) {
    const { range, shown, before, what, words, day, today, pickDay } = dates;
    const { traffic } = stats;
    const cmp = counted(before, COUNTING_SINCE);

    const rows = useMemo<DayRow[]>(() => {
        const visits = new Map((traffic?.days ?? []).map(d => [d.day, d.visits]));
        const days = chartDays(range);
        const earlier = counted(range.kind === 'all' ? null : { kind: 'pick', from: addDays(range.from, -days.length), to: addDays(range.from, -1) }, COUNTING_SINCE);
        return days.map(d => ({ day: d, visitors: visits.get(d) ?? 0, before: earlier ? visits.get(addDays(d, -days.length)) ?? 0 : null }));
    }, [traffic, range]);

    const visits = inRange(stats.visits, shown);
    const firstVisit = stats.visits[0]?.day;
    const people = visits.reduce((a, v) => a + v.people, 0), back = visits.reduce((a, v) => a + v.back, 0), week = visits.reduce((a, v) => a + v.week, 0);
    const devices = new Map<string, number>(), landing = new Map<string, number>(), slots = new Map<string, number>();
    for (const v of visits) {
        for (const k in v.devices) addTo(devices, DEVICE[k] ?? 'Not known', v.devices[k]);
        for (const k in v.landing) addTo(landing, k, v.landing[k]);
        for (const k in v.slots) addTo(slots, k, v.slots[k]);
    }
    const titleOf = pageTitles(stats, consoles);
    const land = topOf(landing, 8).map(([p, n]) => [titleOf.get(p) ?? p, n] as [string, number]);
    const sources = topOf(sourcesIn(traffic, shown), 9);
    const visitors = siteVisits(traffic, shown), clicks = inRange(stats.clicks, shown).length;
    const live = stats.written.filter(w => !w.draft);
    const opened = (r: typeof before) => live.reduce((a, w) => a + openedIn(stats, w.path, r), 0);
    const since = firstVisit ? `Counted since ${shortDay(firstVisit)}.` : 'Nothing counted yet.';
    const line = (values: number[], label: string) => <TrendLine values={values} label={label} fill className="h-7 w-full" />;
    const clickDays = new Map<string, number>();
    for (const c of stats.clicks) addTo(clickDays, c.day);

    return (
        <>
            <StatRow>
                <StatTile label="Visitors" value={traffic ? num(visitors) : '–'} sub={traffic && <Delta now={visitors} before={cmp ? siteVisits(traffic, cmp) : null} what={what} />}
                    foot={line(rows.map(r => Number(r.visitors)), 'Visitors per day')} />
                <StatTile label="People, by our own count" value={num(people)} sub={`One per browser a day. ${since}`}
                    foot={line(chartDays(range).map(d => stats.visits.find(v => v.day === d)?.people ?? 0), 'People per day')} />
                <StatTile label="Buy clicks" value={num(clicks)} href="/admin/insights?tab=money"
                    sub={<Delta now={clicks} before={counted(before, CLICKS_SINCE) ? inRange(stats.clicks, before).length : null} what={what} />}
                    foot={line(chartDays(range).map(d => clickDays.get(d) ?? 0), 'Buy clicks per day')} />
                <StatTile label="Article opens" value={num(opened(shown))} href="/admin/insights?tab=articles"
                    sub={<Delta now={opened(shown)} before={cmp ? opened(cmp) : null} what={what} />}
                    foot={line(openedPerDay(stats, chartDays(range)).map(d => d.opened), 'Article opens per day')} />
            </StatRow>
            <div className="mt-4 grid grid-cols-1 lg:grid-cols-6 gap-4">
                <Panel title="Visitors per day" className="lg:col-span-6"
                    action={<Legend line items={[{ name: 'Visitors', colour: 'var(--page)' }, ...(rows[0]?.before != null ? [{ name: 'Period before', colour: 'var(--fg-muted)' }] : [])]} />}>
                    {traffic ? <DayChart rows={rows} series={[{ key: 'visitors', name: 'Visitors', colour: 'var(--page)' }]} selected={day} onPick={pickDay} today={today} label="Visitors per day" height={260} />
                        : <Quiet>No visitor numbers yet.</Quiet>}
                </Panel>
                <Panel title="Where visitors come from" action={words} className="lg:col-span-3" note="Put more time into the places that already send people.">
                    <BarList rows={sources} empty="Nothing in these dates." />
                </Panel>
                <Panel title="When people visit" action="Bucharest time" className="lg:col-span-3" note={`Brighter is busier. ${since}`}>
                    {slots.size ? <HourMap slots={slots} /> : <Quiet>Nothing in these dates.</Quiet>}
                </Panel>
                <Panel title="Phone or computer" action={words} className="lg:col-span-2" note="Check the busier one first when you change a page.">
                    {devices.size ? <SplitBar percent parts={[['Computer', 'var(--page)'], ['Phone', 'var(--page-2)'], ['Tablet', 'var(--fg-muted)'], ['Not known', 'var(--line-strong)']]
                        .map(([name, colour]) => ({ name, colour, value: devices.get(name) ?? 0 })).filter(p => p.value)} />
                        : <Quiet>Nothing in these dates.</Quiet>}
                </Panel>
                <Panel title="Came back another day" action={words} className="lg:col-span-2">
                    <p className="text-[32px] leading-none font-semibold tabular-nums text-fg">{num(back)} <span className="text-ds-body font-normal text-fg-secondary">of {num(people)}</span></p>
                    <p className="mt-3 text-ds-label font-normal text-fg-secondary">
                        {people ? `${back && pct(back, people) < 1 ? 'Under 1' : pct(back, people)}% had been here on an earlier day, ${num(week)} of them within a week. 5 to 10% is normal for a buying site.` : 'Nothing in these dates.'}
                        {firstVisit && daysBetween(firstVisit, today).length < 30 ? ` Counting only began on ${shortDay(firstVisit)}, so most people haven’t had time to come back yet.` : ''}
                    </p>
                </Panel>
                <Panel title="Where people land first" action={words} className="lg:col-span-2" note={`The first page of each visit. ${since}`}>
                    <BarList rows={land} empty="Nothing in these dates." />
                </Panel>
            </div>
        </>
    );
}
