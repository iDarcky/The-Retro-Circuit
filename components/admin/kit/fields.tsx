'use client';

/**
 * The admin's parts kit. Every editor field is one of these, so they all look, behave
 * and save the same way.
 *
 * Saving model: typed fields (text, number, long text) keep what you type to themselves
 * and hand it over on blur or Enter (`onCommit`). Clicked fields (dropdown, switch,
 * yes/no, chips) commit at once. The form above re-renders once per committed change,
 * never per keystroke, which is what made the old 140-field form lag.
 */

import { useCallback, useEffect, useId, useRef, useState, type ReactNode, type KeyboardEvent } from 'react';
import { Check, X } from 'lucide-react';
import { ListboxControl } from '../../ds/Listbox';

/* Password managers (Dashlane, 1Password, LastPass, Bitwarden) treat spec boxes as login
 * fields. These attributes are what each of them documents for "leave this alone". */
export const noAutofill = {
    autoComplete: 'off',
    'data-form-type': 'other',
    'data-lpignore': 'true',
    'data-1p-ignore': 'true',
    'data-bwignore': 'true',
} as const;

const box = 'h-10 w-full min-w-0 bg-surface-raised border border-line text-ds-body text-fg placeholder:text-fg-muted ' +
    'transition-colors duration-150 hover:border-line-strong focus:outline-none focus:border-fg-secondary';
const boxError = '!border-status-error';

/* ---------- Field frame ---------- */

export function Field({ label, hint, error, htmlFor, wide = false, children, aside }: {
    label: string;
    hint?: ReactNode;
    error?: string | null;
    htmlFor?: string;
    /** Spans both columns of the section grid. */
    wide?: boolean;
    /** Small text or control on the right of the label row. */
    aside?: ReactNode;
    children: ReactNode;
}) {
    return (
        <div className={`min-w-0 ${wide ? 'col-span-full' : ''}`}>
            <div className="flex items-baseline justify-between gap-3 mb-1.5">
                {/* A span tied by aria-labelledby, not a <label for>: Dashlane reads <label> text
                    ("Console name") to decide a box is a name field, and ignores every opt-out. */}
                <span id={htmlFor ? `${htmlFor}-label` : undefined}
                    onClick={() => { if (htmlFor) document.getElementById(htmlFor)?.focus(); }}
                    className={`text-ds-label font-normal cursor-default ${error ? 'text-status-error' : 'text-fg-secondary'}`}>{label}</span>
                {aside && <span className="text-ds-caption text-fg-muted">{aside}</span>}
            </div>
            {children}
            {error ? <p className="mt-1 text-ds-caption text-status-error">{error}</p>
                : hint ? <p className="mt-1 text-ds-caption text-fg-muted">{hint}</p> : null}
        </div>
    );
}

/** A local draft that follows the saved value while you are not editing it. */
function useDraft<T>(value: T, toText: (v: T) => string) {
    const [text, setText] = useState(() => toText(value));
    const editing = useRef(false);
    useEffect(() => { if (!editing.current) setText(toText(value)); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
    // Callers mark editing through these, so the ref never leaves the hook.
    const begin = useCallback(() => { editing.current = true; }, []);
    const end = useCallback(() => { editing.current = false; }, []);
    return { text, setText, begin, end };
}

const blurOnEnter = (e: KeyboardEvent<HTMLInputElement>) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); };

/* ---------- Text ---------- */

export function TextInput({ label, value, onCommit, placeholder, hint, error, wide, mono, type = 'text', suggestions }: {
    label: string; value: string | null | undefined; onCommit: (v: string | null) => void;
    placeholder?: string; hint?: ReactNode; error?: string | null; wide?: boolean; mono?: boolean; type?: 'text' | 'url';
    /** A pick list you can still type past: the box suggests these, and anything new is kept as typed. */
    suggestions?: string[];
}) {
    const id = useId();
    const { text, setText, begin, end } = useDraft(value ?? '', v => v);
    const commit = () => {
        end();
        const next = text.trim() === '' ? null : text.trim();
        if (next !== (value ?? null)) onCommit(next);
    };
    return (
        <Field label={label} hint={hint} error={error} htmlFor={id} wide={wide}>
            {/* type=search, not text: Dashlane and Chrome autofill leave search boxes alone,
                and Dashlane ignored data-form-type on "Console name". */}
            <input id={id} aria-labelledby={`${id}-label`} type={type === 'url' ? 'url' : 'search'} {...noAutofill} className={`${box} px-3 ${mono ? 'font-mono' : ''} ${error ? boxError : ''}`}
                value={text} placeholder={placeholder} list={suggestions?.length ? `${id}-list` : undefined}
                onFocus={begin}
                onChange={(e) => setText(e.target.value)}
                onBlur={commit} onKeyDown={blurOnEnter} />
            {!!suggestions?.length && (
                <datalist id={`${id}-list`}>{suggestions.map(o => <option key={o} value={o} />)}</datalist>
            )}
        </Field>
    );
}

/**
 * A pick list that takes new values: shows the known values, and anything typed that
 * is not on the list is saved as typed (and joins the list next time, because the list
 * is read from what is already in the database).
 */
export function ComboInput({ label, value, onCommit, options, placeholder = 'Pick or type', hint, error, wide }: {
    label: string; value: string | null | undefined; onCommit: (v: string | null) => void;
    options: string[]; placeholder?: string; hint?: ReactNode; error?: string | null; wide?: boolean;
}) {
    // Match a known value regardless of case, so "ips lcd" saves as "IPS LCD".
    const commit = (v: string | null) => {
        const known = v ? options.find(o => o.toLowerCase() === v.toLowerCase()) : undefined;
        onCommit(known ?? v);
    };
    return <TextInput label={label} value={value} onCommit={commit} placeholder={placeholder} hint={hint} error={error} wide={wide} suggestions={options} />;
}

export function TextArea({ label, value, onCommit, placeholder, hint, error, rows = 4, aside, wide = true }: {
    label: string; value: string | null | undefined; onCommit: (v: string | null) => void;
    placeholder?: string; hint?: ReactNode; error?: string | null; rows?: number; aside?: ReactNode; wide?: boolean;
}) {
    const id = useId();
    const { text, setText, begin, end } = useDraft(value ?? '', v => v);
    const commit = () => {
        end();
        const next = text.trim() === '' ? null : text;
        if (next !== (value ?? null)) onCommit(next);
    };
    return (
        <Field label={label} hint={hint} error={error} htmlFor={id} wide={wide} aside={aside}>
            <textarea id={id} aria-labelledby={`${id}-label`} {...noAutofill} rows={rows}
                className={`${box} h-auto px-3 py-2 leading-relaxed resize-y ${error ? boxError : ''}`}
                value={text} placeholder={placeholder}
                onFocus={begin}
                onChange={(e) => setText(e.target.value)} onBlur={commit} />
        </Field>
    );
}

/* ---------- Number ---------- */

export type Unit = { label: string; factor: number };

/** Picks the biggest unit the stored number divides into cleanly (8192 MB shows as 8 GB). */
function bestUnit(stored: number | null | undefined, units: Unit[]): Unit {
    const asc = [...units].sort((a, b) => a.factor - b.factor);
    if (!stored) return units[0];
    const clean = (n: number) => Math.abs(n - Math.round(n * 1000) / 1000) < 1e-9;
    return [...asc].reverse().find(u => stored >= u.factor && clean(stored / u.factor)) ?? asc[0];
}

const fmt = (n: number) => String(Math.round(n * 1000) / 1000);
const parseNum = (s: string): number | null => {
    const t = s.trim().replace(',', '.');
    if (t === '') return null;
    const n = Number(t);
    return Number.isFinite(n) ? n : NaN;
};

/**
 * A number box without the browser's arrows. Accepts "1,05" from comma keyboards.
 * `suffix` is a fixed unit (mAh, g). `units` gives a switch (GB | MB) and the value is
 * stored in the smallest unit (factor 1).
 */
export function NumberInput({ label, value, onCommit, suffix, units, integer = false, min, max, placeholder, hint, error, wide }: {
    label: string; value: number | null | undefined; onCommit: (v: number | null) => void;
    suffix?: string; units?: Unit[]; integer?: boolean; min?: number; max?: number;
    placeholder?: string; hint?: ReactNode; error?: string | null; wide?: boolean;
}) {
    const id = useId();
    const [unit, setUnit] = useState<Unit | null>(() => (units ? bestUnit(value, units) : null));
    const factor = unit?.factor ?? 1;
    const { text, setText, begin, end } = useDraft(value, v => (v === null || v === undefined ? '' : fmt(v / factor)));
    const [localError, setLocalError] = useState<string | null>(null);

    const commitText = (t: string, f: number) => {
        end();
        const n = parseNum(t);
        if (Number.isNaN(n)) { setLocalError('Numbers only.'); return; }
        setLocalError(null);
        let stored = n === null ? null : n * f;
        if (stored !== null && integer) stored = Math.round(stored);
        if (stored !== null && min !== undefined && stored < min) { setLocalError(`At least ${min}.`); return; }
        if (stored !== null && max !== undefined && stored > max) { setLocalError(`At most ${max}.`); return; }
        if (stored !== (value ?? null)) onCommit(stored);
    };
    const switchUnit = (u: Unit) => {
        setUnit(u);
        // Same number, new unit: "8" then MB means 8 MB, which is what someone switching
        // the unit after typing meant.
        commitText(text, u.factor);
    };

    return (
        <Field label={label} hint={hint} error={error ?? localError} htmlFor={id} wide={wide}>
            <div className={`flex ${box} p-0 focus-within:border-fg-secondary ${error || localError ? boxError : ''}`}>
                <input id={id} aria-labelledby={`${id}-label`} type="search" inputMode="decimal" {...noAutofill}
                    className="flex-1 min-w-0 bg-transparent px-3 text-ds-body text-fg tabular-nums placeholder:text-fg-muted focus:outline-none"
                    value={text} placeholder={placeholder}
                    onFocus={begin}
                    onChange={(e) => setText(e.target.value)}
                    onBlur={() => commitText(text, factor)} onKeyDown={blurOnEnter} />
                {suffix && <span className="flex items-center pr-3 font-mono text-ds-caption text-fg-muted select-none">{suffix}</span>}
                {units && (
                    <span className="flex border-l border-line" role="group" aria-label={`${label} unit`}>
                        {units.map(u => (
                            <button key={u.label} type="button" onClick={() => switchUnit(u)} aria-pressed={unit?.label === u.label}
                                className={`px-2.5 font-mono text-ds-caption ${unit?.label === u.label ? 'bg-fg text-surface-page' : 'text-fg-muted hover:text-fg'}`}>
                                {u.label}
                            </button>
                        ))}
                    </span>
                )}
            </div>
        </Field>
    );
}

/* ---------- Dropdown ---------- */

export type Option = { value: string; label: string };
const NONE = '__none__';

type SelectControlProps = {
    id?: string; value: string | null | undefined; onCommit: (v: string | null) => void;
    options: (Option | string)[]; placeholder?: string; clearable?: boolean; error?: boolean; className?: string; disabled?: boolean; ariaLabel?: string; ariaLabelledby?: string;
};

/** The bare dropdown (no label). Shares the site's list (components/ds/Listbox). */
export function SelectControl({ id, value, onCommit, options, placeholder = 'Not set', clearable = true, error, className = '', disabled, ariaLabel, ariaLabelledby }: SelectControlProps) {
    const opts: Option[] = options.map(o => (typeof o === 'string' ? { value: o, label: o } : o));
    // A stored value outside the list stays visible rather than silently blank.
    if (value && !opts.some(o => o.value === value)) opts.unshift({ value, label: `${value} (not in list)` });
    const list = clearable ? [{ value: NONE, label: placeholder, muted: true }, ...opts] : opts;
    return (
        <ListboxControl id={id} ariaLabel={ariaLabel} ariaLabelledby={ariaLabelledby} disabled={disabled} placeholder={placeholder}
            value={value ?? NONE} options={list} onChange={(v) => onCommit(v === NONE ? null : v)}
            className={className}
            triggerClassName={`${box} px-3 aria-expanded:border-fg-secondary ${error ? boxError : ''}`} />
    );
}

/** A labelled dropdown. "Not set" clears the value. */
export function Select({ label, value, onCommit, options, placeholder = 'Not set', hint, error, wide, clearable = true }: {
    label: string; value: string | null | undefined; onCommit: (v: string | null) => void;
    options: (Option | string)[]; placeholder?: string; hint?: ReactNode; error?: string | null; wide?: boolean; clearable?: boolean;
}) {
    const id = useId();
    return (
        <Field label={label} hint={hint} error={error} htmlFor={id} wide={wide}>
            <SelectControl id={id} ariaLabelledby={`${id}-label`} value={value} onCommit={onCommit} options={options} placeholder={placeholder} clearable={clearable} error={!!error} />
        </Field>
    );
}

/* ---------- Choices ---------- */

/** A row of buttons, one pressed. Good for 2 to 5 short options. */
export function Segmented<T extends string>({ label, value, onCommit, options, hint, wide }: {
    label: string; value: T | null | undefined; onCommit: (v: T | null) => void;
    options: { value: T; label: string }[]; hint?: ReactNode; wide?: boolean;
}) {
    return (
        <Field label={label} hint={hint} wide={wide}>
            <div className="flex h-10 border border-line bg-surface-raised" role="radiogroup" aria-label={label}>
                {options.map(o => {
                    const on = value === o.value;
                    return (
                        <button key={o.value} type="button" role="radio" aria-checked={on}
                            onClick={() => onCommit(on ? null : o.value)}
                            className={`flex-1 px-2 border-r border-line last:border-r-0 text-ds-label font-normal whitespace-nowrap ${on ? 'bg-fg text-surface-page' : 'text-fg-secondary hover:text-fg hover:bg-surface-card'}`}>
                            {o.label}
                        </button>
                    );
                })}
            </div>
        </Field>
    );
}

/** Yes / No / Unknown. Unknown is its own answer: "nobody checked" is not "no". */
export function TriState({ label, value, onCommit, hint, wide }: {
    label: string; value: boolean | null | undefined; onCommit: (v: boolean | null) => void; hint?: ReactNode; wide?: boolean;
}) {
    const opts = [{ v: null, l: 'Unknown' }, { v: true, l: 'Yes' }, { v: false, l: 'No' }] as const;
    const cur = value === true ? true : value === false ? false : null;
    return (
        <Field label={label} hint={hint} wide={wide}>
            <div className="flex h-10 border border-line bg-surface-raised" role="radiogroup" aria-label={label}>
                {opts.map(o => {
                    const on = cur === o.v;
                    const tone = !on ? 'text-fg-secondary hover:text-fg hover:bg-surface-card'
                        : o.v === true ? 'bg-emerald-500/15 text-status-success'
                        : o.v === false ? 'bg-rose-500/15 text-status-error'
                        : 'bg-surface-card text-fg';
                    return (
                        <button key={String(o.v)} type="button" role="radio" aria-checked={on} onClick={() => onCommit(o.v)}
                            className={`flex-1 px-2 border-r border-line last:border-r-0 text-ds-label font-normal ${tone}`}>
                            {o.l}
                        </button>
                    );
                })}
            </div>
        </Field>
    );
}

/** An on/off switch with its label beside it. For settings, not for specs that can be unknown. */
export function Switch({ label, checked, onCommit, hint }: { label: string; checked: boolean; onCommit: (v: boolean) => void; hint?: ReactNode }) {
    return (
        <div className="min-w-0">
            <button type="button" role="switch" aria-checked={checked} onClick={() => onCommit(!checked)}
                className="group flex items-center gap-3 min-h-10 text-left">
                <span className={`relative w-9 h-5 shrink-0 border transition-colors ${checked ? 'bg-violet-600 border-violet-600' : 'bg-surface-raised border-line-strong group-hover:border-fg-muted'}`}>
                    <span className={`absolute top-[3px] w-3 h-3 transition-[left] duration-150 ${checked ? 'left-[19px] bg-white' : 'left-[3px] bg-fg-muted'}`} />
                </span>
                <span className="text-ds-body text-fg">{label}</span>
            </button>
            {hint && <p className="text-ds-caption text-fg-muted">{hint}</p>}
        </div>
    );
}

/** A square checkbox. */
export function Checkbox({ label, checked, onCommit }: { label: string; checked: boolean; onCommit: (v: boolean) => void }) {
    return (
        <button type="button" role="checkbox" aria-checked={checked} onClick={() => onCommit(!checked)}
            className="group inline-flex items-center gap-2.5 min-h-8 text-left">
            <span className={`w-4 h-4 shrink-0 border flex items-center justify-center ${checked ? 'bg-violet-600 border-violet-600' : 'bg-surface-raised border-line-strong group-hover:border-fg-muted'}`}>
                {checked && <Check size={12} strokeWidth={2.5} className="text-white" />}
            </span>
            <span className="text-ds-body text-fg">{label}</span>
        </button>
    );
}

/** Pick any number of options. Stores an array, or null when nothing is picked. */
export function Chips({ label, value, onCommit, options, hint, wide = true }: {
    label: string; value: string[] | null | undefined; onCommit: (v: string[] | null) => void;
    options: (Option | string)[]; hint?: ReactNode; wide?: boolean;
}) {
    const cur = value ?? [];
    const opts: Option[] = options.map(o => (typeof o === 'string' ? { value: o, label: o } : o));
    const toggle = (v: string) => {
        const next = cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v];
        onCommit(next.length ? next : null);
    };
    return (
        <Field label={label} hint={hint} wide={wide}>
            <div className="flex flex-wrap gap-1.5">
                {opts.map(o => {
                    const on = cur.includes(o.value);
                    return (
                        <button key={o.value} type="button" aria-pressed={on} onClick={() => toggle(o.value)}
                            className={`h-8 px-3 border text-ds-label font-normal ${on ? 'bg-fg text-surface-page border-fg' : 'border-line text-fg-secondary hover:border-fg-muted hover:text-fg'}`}>
                            {o.label}
                        </button>
                    );
                })}
            </div>
        </Field>
    );
}

/** Free tags: type and press Enter. For lists like "known for" or colours. */
export function Tags({ label, value, onCommit, placeholder = 'Type and press Enter', hint }: {
    label: string; value: string[] | null | undefined; onCommit: (v: string[] | null) => void; placeholder?: string; hint?: ReactNode;
}) {
    const id = useId();
    const [text, setText] = useState('');
    const cur = value ?? [];
    const add = () => {
        const t = text.trim();
        setText('');
        if (t && !cur.includes(t)) onCommit([...cur, t]);
    };
    return (
        <Field label={label} hint={hint} htmlFor={id} wide>
            <div className={`${box} h-auto min-h-10 flex flex-wrap items-center gap-1.5 px-2 py-1.5 focus-within:border-fg-secondary`}>
                {cur.map(t => (
                    <span key={t} className="inline-flex items-center gap-1 h-7 pl-2 pr-1 border border-line-strong text-ds-label text-fg">
                        {t}
                        <button type="button" aria-label={`Remove ${t}`} onClick={() => { const n = cur.filter(x => x !== t); onCommit(n.length ? n : null); }}
                            className="text-fg-muted hover:text-fg"><X size={12} /></button>
                    </span>
                ))}
                <input id={id} aria-labelledby={`${id}-label`} type="search" {...noAutofill} value={text} placeholder={cur.length ? '' : placeholder}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); }
                        if (e.key === 'Backspace' && !text && cur.length) { const n = cur.slice(0, -1); onCommit(n.length ? n : null); }
                    }}
                    onBlur={add}
                    className="flex-1 min-w-[120px] h-7 bg-transparent px-1 text-ds-body text-fg placeholder:text-fg-muted focus:outline-none" />
            </div>
        </Field>
    );
}

/* ---------- Date ---------- */

export type DatePrecision = 'year' | 'month' | 'day';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/**
 * A release date known to the year, the month or the day. Stored as a full date
 * (missing parts become 01) plus the precision, which is what the site reads.
 */
export function DateField({ label, date, precision, onCommit, hint, wide }: {
    label: string; date: string | null | undefined; precision: DatePrecision | null | undefined;
    onCommit: (v: { date: string | null; precision: DatePrecision | null }) => void; hint?: ReactNode; wide?: boolean;
}) {
    const id = useId();
    const p: DatePrecision = precision ?? 'day';
    const [y, m, d] = (date ?? '').slice(0, 10).split('-');
    const { text: yearText, setText: setYear, begin, end } = useDraft(y ?? '', v => v);
    const [err, setErr] = useState<string | null>(null);

    const save = (year: string, month: string | undefined, day: string | undefined, prec: DatePrecision) => {
        if (!year) { setErr(null); onCommit({ date: null, precision: null }); return; }
        if (!/^\d{4}$/.test(year)) { setErr('A four-digit year.'); return; }
        const mm = prec === 'year' ? '01' : (month || '01');
        const dd = prec === 'day' ? (day || '01') : '01';
        const probe = new Date(Date.UTC(+year, +mm - 1, +dd));
        if (probe.getUTCMonth() !== +mm - 1) { setErr('That day does not exist.'); return; }
        setErr(null);
        onCommit({ date: `${year}-${mm}-${dd}`, precision: prec });
    };

    const days = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'));
    return (
        <Field label={label} hint={hint} error={err} htmlFor={id} wide={wide}>
            <div className="flex gap-2">
                <div className="flex h-10 border border-line bg-surface-raised shrink-0" role="radiogroup" aria-label="Known to the">
                    {(['year', 'month', 'day'] as const).map(x => (
                        <button key={x} type="button" role="radio" aria-checked={p === x}
                            onClick={() => save(yearText, m, d, x)}
                            className={`px-2.5 border-r border-line last:border-r-0 text-ds-caption ${p === x ? 'bg-fg text-surface-page' : 'text-fg-muted hover:text-fg'}`}>
                            {x.charAt(0).toUpperCase() + x.slice(1)}
                        </button>
                    ))}
                </div>
                <input id={id} aria-labelledby={`${id}-label`} type="search" {...noAutofill} inputMode="numeric" maxLength={4} placeholder="Year"
                    className={`${box} px-3 !w-20 shrink-0 tabular-nums ${err ? boxError : ''}`}
                    value={yearText}
                    onFocus={begin}
                    onChange={(e) => setYear(e.target.value.replace(/\D/g, ''))}
                    onBlur={() => { end(); save(yearText, m, d, p); }} onKeyDown={blurOnEnter} />
                {p !== 'year' && (
                    <SelectControl ariaLabel="Month" value={date ? m : null} disabled={!yearText} clearable={false} placeholder="Month"
                        className="flex-1" onCommit={(v) => save(yearText, v ?? undefined, d, p)}
                        options={MONTHS.map((n, i) => ({ value: String(i + 1).padStart(2, '0'), label: n }))} />
                )}
                {p === 'day' && (
                    <SelectControl ariaLabel="Day" value={date ? d : null} disabled={!yearText} clearable={false} placeholder="Day"
                        className="!w-24 shrink-0" onCommit={(v) => save(yearText, m, v ?? undefined, p)}
                        options={days.map(n => ({ value: n, label: String(+n) }))} />
                )}
            </div>
        </Field>
    );
}

/* ---------- CPU clusters ---------- */

export type Cluster = { count: number | null; core: string; clock_mhz: number | null; uarch_year: number | null };

/**
 * One row per big/little cluster, fastest first. Commits the whole list on each change.
 * Clocks are not per core row: the chip's lowest and top clock are separate fields.
 * `cores` is the pick list for the core name; `years` fills the design year when a known
 * core is picked and the year is still empty.
 */
export function Clusters({ label, value, onCommit, hint, cores = [], years = {} }: {
    label: string; value: Cluster[] | null | undefined; onCommit: (v: Cluster[] | null) => void; hint?: ReactNode;
    cores?: string[]; years?: Record<string, number>;
}) {
    const listId = useId();
    const rows = value ?? [];
    const [draft, setDraft] = useState<Cluster[]>(rows);
    // Follow a new saved value (React's "adjust state when a prop changes" pattern).
    const [seenValue, setSeenValue] = useState(value);
    if (value !== seenValue) { setSeenValue(value); setDraft(value ?? []); }
    const commit = (next: Cluster[]) => {
        // Same spelling as the list, whatever the case typed; and the year from the core if empty.
        const tidy = next.map(c => {
            const known = cores.find(o => o.toLowerCase() === (c.core ?? '').trim().toLowerCase());
            const core = known ?? (c.core ?? '').trim();
            return { ...c, core, clock_mhz: null, uarch_year: c.uarch_year ?? years[core] ?? null };
        });
        setDraft(tidy);
        onCommit(tidy.length ? tidy : null);
    };
    const edit = (i: number, k: keyof Cluster, raw: string) =>
        setDraft(d => d.map((c, j) => j !== i ? c : { ...c, [k]: k === 'core' ? raw : (raw.trim() === '' ? null : Number(raw.replace(',', '.')) || null) }));
    const cell = `${box} h-9 px-2 tabular-nums`;
    const total = draft.reduce((s, c) => s + (Number(c.count) || 0), 0);
    return (
        <Field label={label} wide hint={hint} aside={total ? `${total} cores in total` : undefined}>
            <datalist id={listId}>{cores.map(o => <option key={o} value={o} />)}</datalist>
            <div className="border border-line">
                <div className="grid grid-cols-[64px_minmax(0,1fr)_80px_36px] gap-2 px-2 py-1.5 bg-surface-raised text-ds-caption text-fg-muted">
                    <span>Cores</span><span>Core</span><span>Year</span><span />
                </div>
                {draft.map((c, i) => (
                    <div key={i} className="grid grid-cols-[64px_minmax(0,1fr)_80px_36px] gap-2 px-2 py-1.5 border-t border-line items-center"
                        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) commit(draft); }}>
                        <input type="search" {...noAutofill} inputMode="numeric" aria-label={`Cluster ${i + 1} cores`} className={cell} placeholder="4"
                            value={c.count ?? ''} onChange={(e) => edit(i, 'count', e.target.value)} />
                        <input type="search" {...noAutofill} list={listId} aria-label={`Cluster ${i + 1} core`} className={cell} placeholder="Cortex-A78"
                            value={c.core ?? ''} onChange={(e) => edit(i, 'core', e.target.value)} />
                        <input type="search" {...noAutofill} inputMode="numeric" aria-label={`Cluster ${i + 1} design year`} className={cell} placeholder="2020"
                            value={c.uarch_year ?? ''} onChange={(e) => edit(i, 'uarch_year', e.target.value)} />
                        <button type="button" aria-label={`Remove cluster ${i + 1}`} onClick={() => commit(draft.filter((_, j) => j !== i))}
                            className="h-9 flex items-center justify-center text-fg-muted hover:text-status-error"><X size={14} /></button>
                    </div>
                ))}
                <button type="button" onClick={() => setDraft(d => [...d, { count: null, core: '', clock_mhz: null, uarch_year: null }])}
                    className="w-full h-9 border-t border-line text-ds-label font-normal text-fg-secondary hover:text-fg hover:bg-surface-raised">
                    + Add cluster
                </button>
            </div>
        </Field>
    );
}
