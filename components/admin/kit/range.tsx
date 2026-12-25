'use client';

import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { chipClass } from './stats';
import { COUNTING_SINCE, DETAIL_DAYS, addDays, beforeWords, dayCount, longDay, makeRange, rangeBefore, rangeWords, shortDay, type Range, type RangeKind } from '../../../lib/admin/ranges';

/* The dates every dashboard box follows: 7 days, 30 days, all time or picked dates, and one
 * day when a day in a chart is clicked. Kept in the address, so a view can be reloaded. */

export interface RangeStart { range?: string; from?: string; to?: string; day?: string }
export interface Dates {
    /** What the charts draw. */
    range: Range;
    /** What the numbers count: the range, or the one picked day. */
    shown: Range;
    /** The same length just before `shown`. Null for all time. */
    before: Range | null;
    /** "the 7 days before". */
    what: string;
    /** "last 7 days", "25 Dec". */
    words: string;
    day: string | null;
    today: string;
    setKind: (k: RangeKind) => void;
    setDates: (from: string, to: string) => void;
    pickDay: (d: string | null) => void;
}

const KINDS: [RangeKind, string][] = [['7', '7 days'], ['30', '30 days'], ['all', 'All time'], ['pick', 'Pick dates']];

export function useDates(today: string, start: RangeStart, fallback: RangeKind = '7'): Dates {
    const kind = KINDS.some(([k]) => k === start.range) ? (start.range as RangeKind) : fallback;
    const [range, setRange] = useState<Range>(() => makeRange(kind, today, start.from, start.to));
    const [day, setDay] = useState<string | null>(() => {
        const d = start.day && /^\d{4}-\d{2}-\d{2}$/.test(start.day) ? start.day : null;
        return d && d >= range.from && d <= range.to ? d : null;
    });
    const sync = (r: Range, d: string | null) => {
        const url = new URL(window.location.href);
        const put = (k: string, v: string | null) => (v ? url.searchParams.set(k, v) : url.searchParams.delete(k));
        put('range', r.kind === fallback ? null : r.kind);
        put('from', r.kind === 'pick' ? r.from : null);
        put('to', r.kind === 'pick' ? r.to : null);
        put('day', d);
        window.history.replaceState(null, '', url);
    };
    const set = (r: Range, d: string | null) => { setRange(r); setDay(d); sync(r, d); };
    return useMemo(() => {
        const shown: Range = day ? { kind: 'pick', from: day, to: day } : range;
        return {
            range, shown, before: rangeBefore(shown), what: beforeWords(shown), words: rangeWords(shown), day, today,
            setKind: k => set(makeRange(k, today, range.from, range.to), null),
            setDates: (from, to) => set(makeRange('pick', today, from, to), null),
            pickDay: d => set(range, d === day ? null : d),
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- set only wraps the two state setters
    }, [range, day, today]);
}

/** The period before, only when counting had already begun by its first day. */
export const counted = (before: Range | null, since: string | null | undefined): Range | null => (before && since && before.from >= since ? before : null);

export function RangeChips({ dates }: { dates: Dates }) {
    return (
        <div role="group" aria-label="Dates shown" className="flex flex-wrap gap-1.5">
            {KINDS.map(([k, l]) => (
                <button key={k} type="button" aria-pressed={dates.range.kind === k} onClick={() => dates.setKind(k)} className={chipClass(dates.range.kind === k)}>{l}</button>
            ))}
        </div>
    );
}

const dateInput = 'h-9 bg-surface-page border border-line-strong px-2 text-ds-label font-normal text-fg outline-none focus:border-page [color-scheme:dark]';
const stepBtn = 'w-9 h-9 grid place-items-center border border-line-strong text-fg-secondary hover:text-fg hover:border-fg-muted disabled:opacity-30 disabled:pointer-events-none';

/** Under the chips: the date boxes, the picked day with its neighbours, and what is compared with what. */
export function RangeNote({ dates }: { dates: Dates }) {
    const { range, day, before, what, today } = dates;
    const min = addDays(today, 1 - DETAIL_DAYS) > COUNTING_SINCE ? addDays(today, 1 - DETAIL_DAYS) : COUNTING_SINCE;
    const cmp = counted(before, COUNTING_SINCE) ? `Compared with ${what}.` : 'Counting began on 22 November, so there is nothing earlier to compare.';
    return (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 min-h-9 mb-4">
            {range.kind === 'pick' && (
                <span className="flex flex-wrap items-center gap-2 text-ds-label font-normal text-fg-secondary">
                    <label className="flex items-center gap-2">From <input type="date" className={dateInput} min={min} max={today} value={range.from} onChange={e => e.target.value && dates.setDates(e.target.value, range.to)} /></label>
                    <label className="flex items-center gap-2">to <input type="date" className={dateInput} min={min} max={today} value={range.to} onChange={e => e.target.value && dates.setDates(range.from, e.target.value)} /></label>
                </span>
            )}
            {day && (
                <span className="flex flex-wrap items-center gap-1.5">
                    <button type="button" className={stepBtn} disabled={day <= range.from} onClick={() => dates.pickDay(addDays(day, -1))} aria-label="Day before"><ChevronLeft size={16} strokeWidth={1.5} /></button>
                    <button type="button" className={stepBtn} disabled={day >= range.to} onClick={() => dates.pickDay(addDays(day, 1))} aria-label="Day after"><ChevronRight size={16} strokeWidth={1.5} /></button>
                    <span className="px-2 text-ds-body font-semibold text-fg">Only {longDay(day)}</span>
                    <button type="button" onClick={() => dates.pickDay(null)} className="flex items-center gap-1.5 h-9 px-3 border border-line-strong text-ds-label font-normal text-fg-secondary hover:text-fg hover:border-fg-muted">
                        <X size={14} strokeWidth={1.5} aria-hidden="true" /> Back to {range.kind === 'all' ? 'all time' : range.kind === 'pick' ? `${shortDay(range.from)} to ${shortDay(range.to)}` : `${dayCount(range.from, range.to)} days`}
                    </button>
                </span>
            )}
            <span className="text-ds-caption text-fg-muted">{cmp}{day ? '' : ' Click any day in a chart to see just that day.'}</span>
        </div>
    );
}
