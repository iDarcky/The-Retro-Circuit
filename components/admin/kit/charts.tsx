'use client';

import type { ReactNode } from 'react';
import { Area, Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { longDay, shortDay } from '../../../lib/admin/ranges';
import { num } from '../../../lib/admin/stats';

/**
 * The admin's charts: Recharts, drawn square and flat on the site's tokens, and loaded only
 * under /admin. Small shapes (trend lines, bars, meters, the hour map) are plain markup.
 */

export interface Series { key: string; name: string; colour: string }

const axis = { fill: 'var(--fg-muted)', fontSize: 12 };
const MONO = { ...axis, fontFamily: 'var(--font-mono), monospace' };

/** Coloured squares (or lines) naming each series. */
export function Legend({ items, line = false }: { items: { name: string; colour: string }[]; line?: boolean }) {
    return (
        <span className="flex flex-wrap gap-x-4 gap-y-1 text-ds-caption text-fg-secondary">
            {items.map(s => (
                <span key={s.name} className="flex items-center gap-1.5">
                    <span className={line ? 'w-3 h-0.5' : 'w-2 h-2'} style={{ background: s.colour }} aria-hidden="true" />{s.name}
                </span>
            ))}
        </span>
    );
}

function TipBox({ title, rows, foot }: { title: string; rows: { name: string; colour: string; value: number }[]; foot?: ReactNode }) {
    return (
        <div className="border border-line-strong bg-surface-raised px-3 py-2 text-ds-caption text-fg">
            <p className="mb-1 font-semibold">{title}</p>
            {rows.map(r => (
                <p key={r.name} className="flex items-center gap-2 text-fg-secondary">
                    <span className="w-2 h-2 shrink-0" style={{ background: r.colour }} aria-hidden="true" />
                    <span>{r.name}</span>
                    <span className="ml-auto pl-4 font-mono tabular-nums text-fg">{num(r.value)}</span>
                </p>
            ))}
            {foot}
        </div>
    );
}

export type DayRow = { day: string } & Record<string, number | string | null>;

/**
 * One value a day. `area` draws a filled line (with the period before as a thin grey one when the
 * rows carry `before`); `bars` stacks the series. Clicking a day calls `onPick`.
 */
export function DayChart({ rows, series, kind = 'area', height = 240, selected = null, onPick, today, label, unit }: {
    rows: DayRow[]; series: Series[]; kind?: 'area' | 'bars'; height?: number;
    /** The one day being looked at: marked on a line, the only bright one among bars. */
    selected?: string | null; onPick?: (day: string) => void; today: string; label: string; unit?: string;
}) {
    const before = rows.some(r => typeof r.before === 'number');
    const total = rows.reduce((a, r) => a + series.reduce((b, s) => b + (Number(r[s.key]) || 0), 0), 0);
    const tick = (d: string) => (d === today ? 'Today' : shortDay(d));
    return (
        <div role="group" aria-label={`${label}, ${rows.length} days, ${num(total)}${unit ? ` ${unit}` : ''} in all`} className={onPick ? '[&_.recharts-surface]:cursor-pointer' : ''}>
            <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
                <ComposedChart data={rows} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barCategoryGap={rows.length > 14 ? '18%' : '32%'}
                    onClick={e => { const d = e?.activeLabel; if (onPick && typeof d === 'string') onPick(d); }}>
                    <CartesianGrid vertical={false} stroke="var(--line)" strokeOpacity={0.5} />
                    <XAxis dataKey="day" tickFormatter={tick} tick={axis} tickLine={false} axisLine={{ stroke: 'var(--line-strong)' }} minTickGap={24} tickMargin={8}
                        padding={kind === 'area' ? { left: 4, right: 4 } : undefined} />
                    <YAxis tick={MONO} tickLine={false} axisLine={false} width={40} allowDecimals={false} tickFormatter={v => num(Number(v))} />
                    <Tooltip isAnimationActive={false} cursor={{ fill: 'var(--surface-raised)', stroke: 'var(--line-strong)', strokeWidth: 1 }}
                        content={({ active, payload, label: d }) => {
                            if (!active || !payload?.length || typeof d !== 'string') return null;
                            const row = payload[0].payload as DayRow;
                            const shown = series.map(s => ({ name: s.name, colour: s.colour, value: Number(row[s.key]) || 0 })).filter(s => s.value || series.length === 1);
                            return (
                                <TipBox title={d === today ? 'Today so far' : longDay(d)}
                                    rows={[...(shown.length ? shown : [{ name: 'Nothing', colour: 'var(--line-strong)', value: 0 }]), ...(typeof row.before === 'number' ? [{ name: 'Period before', colour: 'var(--fg-muted)', value: row.before }] : [])]}
                                    foot={onPick && rows.length > 1 ? <p className="mt-1 text-fg-muted">Click to see just this day</p> : undefined} />
                            );
                        }} />
                    {kind === 'area' && selected && <ReferenceLine x={selected} stroke="var(--fg)" strokeWidth={1} />}
                    {kind === 'area' && before && <Line type="linear" dataKey="before" stroke="var(--fg-muted)" strokeWidth={1.5} dot={false} activeDot={false} isAnimationActive={false} />}
                    {series.map((s, i) => kind === 'area'
                        ? <Area key={s.key} type="linear" dataKey={s.key} stroke={s.colour} strokeWidth={2} fill={s.colour} fillOpacity={0.16} isAnimationActive={false}
                            dot={rows.length === 1 ? { r: 3, fill: s.colour, strokeWidth: 0 } : false} activeDot={{ r: 4, fill: s.colour, stroke: 'var(--surface-card)', strokeWidth: 2 }} />
                        : <Bar key={s.key} dataKey={s.key} stackId="a" fill={s.colour} maxBarSize={28} isAnimationActive={false}
                            shape={(p: { x?: number; y?: number; width?: number; height?: number; payload?: DayRow }) => {
                                // A hairline of the box shows between stacked parts, and other days dim when one is picked.
                                const under = series.slice(0, i).some(u => Number(p.payload?.[u.key]) > 0);
                                const h = Math.max(0, (p.height ?? 0) - (under ? 2 : 0));
                                return <rect x={p.x} y={p.y} width={p.width} height={h} fill={s.colour} opacity={selected && p.payload?.day !== selected ? 0.3 : 1} />;
                            }} />)}
                </ComposedChart>
            </ResponsiveContainer>
        </div>
    );
}

/** How many readers are still there at each tenth of a page. */
export function ReadingCurve({ curve, height = 190 }: { curve: number[]; height?: number }) {
    const all = curve[0] || 1;
    const rows = curve.map((n, i) => ({ at: i * 10, share: Math.round((n / all) * 100) }));
    return (
        <div role="img" aria-label={`Readers left at each part of the page: ${rows.map(r => `${r.at}% down, ${r.share}%`).join('; ')}`}>
            <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 360, height }}>
                <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--line)" strokeOpacity={0.5} />
                    <XAxis dataKey="at" type="number" domain={[0, 100]} ticks={[0, 50, 100]} tick={axis} tickLine={false} axisLine={{ stroke: 'var(--line-strong)' }} tickMargin={8}
                        tickFormatter={v => (v === 0 ? 'Top' : v === 50 ? 'Halfway' : 'End')} />
                    <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tick={MONO} tickLine={false} axisLine={false} width={44} tickFormatter={v => `${v}%`} />
                    <Tooltip isAnimationActive={false} cursor={{ stroke: 'var(--line-strong)' }}
                        content={({ active, payload }) => {
                            const r = active && payload?.[0]?.payload as { at: number; share: number } | undefined;
                            return r ? (
                                <div className="border border-line-strong bg-surface-raised px-3 py-2 text-ds-caption text-fg">
                                    {r.share}% got {r.at === 0 ? 'this far' : r.at === 100 ? 'to the end' : `${r.at}% down`}
                                </div>
                            ) : null;
                        }} />
                    <Area type="linear" dataKey="share" stroke="var(--page)" strokeWidth={2} fill="var(--page)" fillOpacity={0.16} dot={false} isAnimationActive={false}
                        activeDot={{ r: 4, fill: 'var(--page)', stroke: 'var(--surface-card)', strokeWidth: 2 }} />
                </ComposedChart>
            </ResponsiveContainer>
        </div>
    );
}

/** A trend at a glance, no axes. `fill` adds the soft area under it. */
export function TrendLine({ values, colour = 'var(--page)', label, fill = false, className = 'h-6 w-24' }: {
    values: number[]; colour?: string; label: string; fill?: boolean; className?: string;
}) {
    const max = Math.max(1, ...values);
    const step = 100 / Math.max(1, values.length - 1);
    const pts = values.map((v, i) => `${(i * step).toFixed(2)},${(27 - (v / max) * 24).toFixed(2)}`);
    return (
        <svg viewBox="0 0 100 28" preserveAspectRatio="none" className={`block ${className}`} role="img" aria-label={label}>
            {fill && <polygon points={`0,28 ${pts.join(' ')} 100,28`} fill={colour} fillOpacity={0.18} />}
            <polyline points={pts.join(' ')} fill="none" stroke={colour} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        </svg>
    );
}

/** A thin bar for a share or a rank inside a table. */
export function Meter({ share, colour = 'var(--page)', className = 'h-1' }: { share: number; colour?: string; className?: string }) {
    return (
        <span className={`block bg-surface-raised ${className}`} aria-hidden="true">
            <span className="block h-full" style={{ width: `${Math.max(0, Math.min(100, share))}%`, background: colour }} />
        </span>
    );
}

/** A goal with how far along it is. */
export function Goal({ label, now, target, note }: { label: string; now: number | null; target: number; note?: string }) {
    const share = now == null ? 0 : (now / target) * 100;
    return (
        <li>
            <span className="flex items-baseline justify-between gap-3">
                <span className="text-ds-label font-normal text-fg">{label}</span>
                <span className="font-mono text-ds-caption tabular-nums text-fg-secondary whitespace-nowrap">{now == null ? 'No number yet' : `${num(now)} of ${num(target)}`}</span>
            </span>
            <span className="block mt-2" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={target} aria-valuenow={Math.min(now ?? 0, target)}>
                <Meter share={share} colour={share >= 100 ? 'var(--status-success)' : 'var(--page)'} className="h-2" />
            </span>
            {note && <span className="block mt-1.5 text-ds-caption text-fg-muted">{note}</span>}
        </li>
    );
}

/** Parts of one whole in a single bar, with the names and numbers under it. */
export function SplitBar({ parts, percent = false }: { parts: { name: string; value: number; colour: string }[]; percent?: boolean }) {
    const all = parts.reduce((a, p) => a + p.value, 0) || 1;
    return (
        <div>
            <div className="flex gap-0.5 h-6" aria-hidden="true">
                {parts.filter(p => p.value).map(p => <span key={p.name} className="h-full min-w-[2px]" style={{ flexGrow: p.value, flexBasis: 0, background: p.colour }} />)}
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-ds-label font-normal text-fg-secondary">
                {parts.map(p => (
                    <li key={p.name} className="flex items-center gap-2">
                        <span className="w-2 h-2 shrink-0" style={{ background: p.colour }} aria-hidden="true" />{p.name}
                        <span className="font-mono text-ds-caption tabular-nums text-fg">{percent ? `${Math.round((p.value / all) * 100)}%` : num(p.value)}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** Weekday by two-hour block: the brighter, the busier. `slots` is "1-08" (Monday, 8:00) to a count. */
export function HourMap({ slots }: { slots: Map<string, number> }) {
    const grid = WEEK.map((_, d) => Array.from({ length: 12 }, (_, b) => (slots.get(`${d + 1}-${String(b * 2).padStart(2, '0')}`) ?? 0) + (slots.get(`${d + 1}-${String(b * 2 + 1).padStart(2, '0')}`) ?? 0)));
    const max = Math.max(1, ...grid.flat());
    let best = { d: 0, b: 0 };
    grid.forEach((row, d) => row.forEach((n, b) => { if (n > grid[best.d][best.b]) best = { d, b }; }));
    const hour = (b: number) => `${String(b * 2).padStart(2, '0')}:00 to ${String(b * 2 + 2).padStart(2, '0')}:00`;
    return (
        <div>
            <div role="img" aria-label={`Visits by weekday and hour. Busiest: ${WEEK[best.d]} ${hour(best.b)}.`}>
                {grid.map((row, d) => (
                    <div key={WEEK[d]} className="flex items-center gap-0.5 mb-0.5">
                        <span className="w-9 shrink-0 text-ds-caption text-fg-muted">{WEEK[d]}</span>
                        {row.map((n, b) => (
                            <span key={b} title={`${WEEK[d]} ${hour(b)}: ${n}`} className="flex-1 h-6 bg-surface-raised">
                                <span className="block h-full bg-page" style={{ opacity: n ? 0.18 + 0.82 * (n / max) : 0 }} />
                            </span>
                        ))}
                    </div>
                ))}
                <div className="flex gap-0.5 mt-1.5 font-mono text-ds-caption text-fg-muted">
                    <span className="w-9 shrink-0" />
                    {Array.from({ length: 12 }, (_, b) => <span key={b} className="flex-1">{b % 2 ? '' : String(b * 2).padStart(2, '0')}</span>)}
                </div>
            </div>
            <p className="mt-3 text-ds-caption text-fg-muted">Busiest: {WEEK[best.d]}, {hour(best.b)}.</p>
        </div>
    );
}
