'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import BrandCard, { type BrandCardProps } from './BrandCard';
import Bit from '../brand/Bit';
import { Dropdown, Box, Button, Chip } from '../ds';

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

/** The brand index, laid out like the Vault: filters in a side panel on desktop (stacked
 *  on phones), every brand in the HTML, filtering only hides cards. */
export default function BrandGrid({ brands }: { brands: BrandRow[] }) {
    const [q, setQ] = useState('');
    const [sort, setSort] = useState('most');
    const [origin, setOrigin] = useState<string | null>(null);
    const [size, setSize] = useState<string | null>(null);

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
        <div className="flex flex-col gap-2">
            <span className="font-mono text-ds-caption text-fg-muted">{title}</span>
            <div className="flex gap-2 overflow-x-auto -mx-5 px-5 lg:mx-0 lg:px-0 lg:flex-wrap [scrollbar-width:none]">{children}</div>
        </div>
    );

    return (
        <div className="lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-10">
            <aside aria-label="Filters" className="mb-8 lg:mb-0 lg:sticky lg:top-24 lg:self-start flex flex-col gap-5">
                <label className="flex flex-col gap-1.5">
                    <span className="font-mono text-ds-caption text-fg-muted">Search</span>
                    <span className="relative">
                        <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-muted" aria-hidden />
                        <input
                            value={q}
                            onChange={(e) => { setQ(e.target.value); }}
                            autoComplete="off" data-form-type="other" data-lpignore="true" data-1p-ignore="" placeholder="Brand name"
                            className="h-10 w-full bg-surface-raised border border-line pl-9 pr-3 text-ds-body text-fg placeholder:text-fg-muted focus:outline-none focus:border-fg-secondary transition-colors duration-150"
                        />
                    </span>
                </label>
                <Dropdown label="Sort by" value={sort} onChange={setSort} options={SORTS} />
                {group('Line-up size', SIZES.map((s) => (
                    <Chip key={s.id} className="shrink-0 whitespace-nowrap" selected={size === s.id} onClick={() => { setSize(size === s.id ? null : s.id); }}>{s.label}</Chip>
                )))}
                {origins.length > 1 && group('Based in', origins.map((o) => (
                    <Chip key={o} className="shrink-0 whitespace-nowrap" selected={origin === o} onClick={() => { setOrigin(origin === o ? null : o); }}>{o}</Chip>
                )))}
            </aside>

            <section aria-label="All brands">
                <div className="flex items-center justify-between gap-4 mb-5 font-mono text-ds-label text-fg-muted" aria-live="polite">
                    <span><span className="text-fg">{list.length}</span> of {brands.length} brands</span>
                    {active && <button type="button" onClick={reset} className="text-fg-secondary hover:text-fg underline underline-offset-4 transition-colors duration-150">Clear filters</button>}
                </div>
                {list.length === 0 ? (
                    <Box className="flex flex-col sm:flex-row items-center gap-6 px-6 py-12 justify-center">
                        <Bit size={110} />
                        <div>
                            <p className="font-pixel text-ds-title text-fg">No brand matches that.</p>
                            <Button className="mt-4" onClick={reset}>Clear filters</Button>
                        </div>
                    </Box>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3 md:gap-4">
                        {list.map(({ key, origin: _o, ...b }) => <BrandCard key={key} {...b} />)}
                    </div>
                )}
            </section>
        </div>
    );
}
