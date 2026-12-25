'use client';

import { BarList, Delta, Panel, StatRow, StatTile } from '../kit/stats';
import { DayChart } from '../kit/charts';
import { shopColour } from '../insights/shared';
import { WhatsLeft, type Tick } from './rail';
import { addDays } from '../../../lib/admin/ranges';
import { NO_NUMBERS, num, type ConsoleFacts, type Numbers } from '../../../lib/admin/stats';

export interface Sidebar { numbers: Numbers | null; facts: ConsoleFacts | null; google: { text: string; bad: boolean } }

/** A live console's own numbers, above its fields. */
export function ConsoleStrip({ side, slug }: { side: Sidebar; slug: string }) {
    const { numbers } = side;
    if (!numbers) return null;
    const n = numbers.bySlug[slug] ?? NO_NUMBERS;
    const counted = !!numbers.freshness?.syncedAt;
    const v = (x: number) => (counted ? num(x) : '–');
    return (
        <div className="mb-5">
            <StatRow>
                <StatTile label="Visitors, 7 days" value={v(n.v7)} sub={counted ? <Delta now={n.v7} before={n.before7} what="the 7 days before" /> : 'No visitor numbers yet'} />
                <StatTile label="Visitors, 30 days" value={v(n.v30)} sub={n.rank ? `Number ${n.rank} of ${numbers.live} live consoles` : 'Nobody yet'} />
                <StatTile label="Visitors, all time" value={v(n.all)} sub="Since 22 November" />
                <StatTile label="Buy clicks" value={num(n.clicks)} sub="Since 1 December" />
            </StatRow>
        </div>
    );
}

export function ConsoleRail({ side, slug, live, checked }: { side: Sidebar; slug: string; live: boolean; checked: boolean }) {
    const { numbers, facts, google } = side;
    const n = numbers?.bySlug[slug] ?? NO_NUMBERS;
    const ticks: Tick[] = facts ? [
        { label: 'Main photo', done: facts.photo, note: facts.photo ? undefined : 'Needed to publish' },
        ...(facts.variant ? [] : [{ label: 'A variant', done: false, note: 'Holds the specs' }]),
        { label: 'Price', done: facts.price },
        { label: 'Buy link', done: facts.link !== 'no', note: facts.link === 'not needed' ? 'Not needed' : facts.link === 'no' ? 'Opens an Amazon search' : undefined },
        { label: 'Description', done: facts.description },
        { label: 'Pros and cons', done: facts.prosCons },
        { label: 'Checked by hand', done: checked, note: checked ? undefined : 'Your turn' },
    ] : [];
    return (
        <aside aria-label="About this console" className="grid gap-4 content-start sm:max-xl:grid-cols-2">
            {!!ticks.length && <WhatsLeft ticks={ticks} />}
            {live && numbers && (
                <>
                    <Panel title="Visitors, last 2 weeks">
                        {n.trend.some(Boolean) ? (
                            <DayChart rows={n.trend.map((v, i) => ({ day: addDays(numbers.today, i - n.trend.length + 1), v }))} series={[{ key: 'v', name: 'Visitors', colour: 'var(--page)' }]}
                                today={numbers.today} label="Visitors per day" height={150} />
                        ) : <p className="text-ds-label font-normal text-fg-muted">Nobody opened this page in the last 2 weeks.</p>}
                    </Panel>
                    <Panel title="Buy clicks by shop"><BarList rows={n.shops} empty="No buy clicks yet." colourOf={shopColour} /></Panel>
                    <Panel title="On Google"><p className={`text-ds-label font-normal ${google.bad ? 'text-status-warning' : 'text-fg-secondary'}`}>{google.text}</p></Panel>
                </>
            )}
        </aside>
    );
}
