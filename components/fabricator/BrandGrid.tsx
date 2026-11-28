'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import BrandCard, { type BrandCardProps } from './BrandCard';
import { Dropdown, Box, Button } from '../ds';

export type BrandRow = BrandCardProps & { key: string };

const SORTS = [
    { value: 'most', label: 'Most handhelds' },
    { value: 'az', label: 'A to Z' },
];

/** The brand index: a search box and a sort, then every brand at once (all links are in
 *  the HTML for search engines; filtering only hides cards). */
export default function BrandGrid({ brands }: { brands: BrandRow[] }) {
    const [q, setQ] = useState('');
    const [sort, setSort] = useState('most');

    const list = useMemo(() => {
        const term = q.trim().toLowerCase();
        const out = brands.filter((b) => !term || b.name.toLowerCase().includes(term));
        return sort === 'az'
            ? [...out].sort((a, b) => a.name.localeCompare(b.name))
            : [...out].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    }, [brands, q, sort]);

    return (
        <div>
            <div className="flex flex-col sm:flex-row sm:items-end gap-3 mb-6">
                <label className="flex flex-col gap-1.5 sm:w-72">
                    <span className="font-mono text-ds-caption text-fg-muted">Search</span>
                    <span className="relative">
                        <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-muted" aria-hidden />
                        <input
                            value={q}
                            onChange={(e) => { setQ(e.target.value); }}
                            placeholder="Brand name"
                            className="h-10 w-full bg-surface-raised border border-line pl-9 pr-3 text-ds-body text-fg placeholder:text-fg-muted focus:outline-none focus:border-fg-secondary transition-colors duration-150"
                        />
                    </span>
                </label>
                <Dropdown label="Sort by" value={sort} onChange={setSort} options={SORTS} className="sm:w-52" />
                <span className="sm:ml-auto font-mono text-ds-label text-fg-muted" aria-live="polite">
                    <span className="text-fg">{list.length}</span> of {brands.length} brands
                </span>
            </div>

            {list.length === 0 ? (
                <Box className="px-6 py-12 text-center">
                    <p className="font-pixel text-ds-title text-fg">No brand by that name.</p>
                    <Button className="mt-4" onClick={() => { setQ(''); }}>Clear search</Button>
                </Box>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 md:gap-4">
                    {list.map(({ key, ...b }) => <BrandCard key={key} {...b} />)}
                </div>
            )}
        </div>
    );
}
