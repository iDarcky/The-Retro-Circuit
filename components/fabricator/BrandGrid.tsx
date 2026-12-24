'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import BrandCard, { type BrandCardProps } from './BrandCard';
import Bit from '../brand/Bit';
import { Choice, Dropdown, labelText } from '../look/controls';
import { button, field, inlineLink, WIDE } from '../look/styles';

export type BrandRow = BrandCardProps & { key: string; origin: string | null };

const SORTS = [
    { value: 'most', label: 'Most handhelds' },
    { value: 'az', label: 'A to Z' },
];
const SIZES = [
    { id: 'big', label: '5 or more', test: (n: number) => n >= 5 },
    { id: 'mid', label: '2 to 4', test: (n: number) => n >= 2 && n <= 4 },
    { id: 'one', label: 'Just one', test: (n: number) => n === 1 },
];

/** The brand index, laid out like the Vault: filters in a side panel on computers (above the
 *  list on phones), every brand in the HTML, filtering only hides cards. */
export default function BrandGrid({ brands }: { brands: BrandRow[] }) {
    const [q, setQ] = useState('');
    const [sort, setSort] = useState('most');
    const [origin, setOrigin] = useState<string | null>(null);
    const [size, setSize] = useState<string | null>(null);
    const [more, setMore] = useState(false);

    const origins = useMemo(() => {
        const n = new Map<string, number>();
        for (const b of brands) if (b.origin) n.set(b.origin, (n.get(b.origin) ?? 0) + 1);
        return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
    }, [brands]);

    const list = useMemo(() => {
        const term = q.trim().toLowerCase();
        const sizeDef = SIZES.find((s) => s.id === size);
        const out = brands.filter((b) =>
            (!term || b.name.toLowerCase().includes(term)) &&
            (!origin || b.origin === origin) &&
            (!sizeDef || sizeDef.test(b.count)),
        );
        return sort === 'az'
            ? out.sort((a, b) => a.name.localeCompare(b.name))
            : out.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    }, [brands, q, sort, origin, size]);

    const active = !!(q || origin || size);
    const reset = () => { setQ(''); setOrigin(null); setSize(null); };

    const group = (title: string, children: React.ReactNode) => (
        <div role="group" aria-label={title} className="flex flex-col gap-2">
            <span className={labelText}>{title}</span>
            <div className="flex flex-wrap gap-2">{children}</div>
        </div>
    );
    const picked = (size ? 1 : 0) + (origin ? 1 : 0);

    return (
        <div className={`${WIDE} pt-7 lg:pt-11 pb-14 lg:pb-20 lg:grid lg:grid-cols-[252px_minmax(0,1fr)] lg:gap-11`}>
            <aside aria-label="Filters" className="mb-7 lg:mb-0 lg:sticky lg:top-8 lg:self-start flex flex-col gap-4 lg:gap-5">
                <label className="flex flex-col gap-1.5">
                    <span className={labelText}>Search</span>
                    <span className="relative">
                        <Search size={20} strokeWidth={2} className="absolute left-4 top-1/2 -translate-y-1/2 text-fg-secondary" aria-hidden />
                        <input
                            value={q}
                            onChange={(e) => { setQ(e.target.value); }}
                            autoComplete="off" data-form-type="other" data-lpignore="true" data-1p-ignore="" placeholder="Brand name"
                            className={`${field} !pl-12`}
                        />
                    </span>
                </label>
                <Dropdown label="Sort by" value={sort} onChange={setSort} options={SORTS} />
                <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className={`${button.line} lg:hidden w-full`}>
                    {more ? 'Fewer filters' : 'More filters'}{!more && picked > 0 && ` (${picked} on)`}
                </button>
                <div className={`${more ? 'flex' : 'hidden'} lg:flex flex-col gap-4 lg:gap-5`}>
                    {group('Line-up size', SIZES.map((s) => (
                        <Choice key={s.id} selected={size === s.id} onClick={() => { setSize(size === s.id ? null : s.id); }}>{s.label}</Choice>
                    )))}
                    {origins.length > 1 && group('Based in', origins.map((o) => (
                        <Choice key={o} selected={origin === o} onClick={() => { setOrigin(origin === o ? null : o); }}>{o}</Choice>
                    )))}
                </div>
            </aside>

            <section aria-label="All brands">
                <div className="flex items-center justify-between gap-4 mb-3 lg:mb-4 min-h-[36px] text-fg-secondary" aria-live="polite">
                    <span><span className="font-bold text-fg tabular-nums">{list.length}</span> of {brands.length} brands</span>
                    {active && <button type="button" onClick={reset} className={`${inlineLink} min-h-[44px]`}>Clear filters</button>}
                </div>
                {list.length === 0 ? (
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-6 px-6 py-12 border border-line text-center sm:text-left">
                        <Bit size={110} />
                        <div>
                            <p className="text-[24px] leading-[1.3] font-bold">No brand matches that.</p>
                            <button type="button" className={`${button.line} mt-5`} onClick={reset}>Clear filters</button>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 lg:gap-4">
                        {list.map(({ key, origin: _o, ...b }) => <BrandCard key={key} {...b} />)}
                    </div>
                )}
            </section>
        </div>
    );
}
