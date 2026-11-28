'use client';

/* The catalogue, redesigned: every filter visible at once as chips, results update as
 * you tap, and every handheld is on the page at once (images load lazily), so each
 * console page gets a real link in the HTML without a separate A-Z list. */

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import DeviceCard, { type CardDevice, SHAPE_COLOR, osLabel } from './DeviceCard';
import Bit from '../brand/Bit';
import { PageHeader, Chip, Select, Button, Box } from '../ds';

export interface BrowseDevice extends CardDevice {
    released?: number; // ms, for sorting
}

const PRICE_BANDS = [
    { id: 'u60', label: 'Under $60', test: (p: number) => p < 60 },
    { id: '60', label: '$60 to $120', test: (p: number) => p >= 60 && p < 120 },
    { id: '120', label: '$120 to $250', test: (p: number) => p >= 120 && p < 250 },
    { id: '250', label: '$250 and up', test: (p: number) => p >= 250 },
];
const SHAPES = ['Horizontal', 'Vertical', 'Clamshell'];
const SORTS = [
    { id: 'new', label: 'Newest' },
    { id: 'old', label: 'Oldest' },
    { id: 'cheap', label: 'Cheapest' },
    { id: 'dear', label: 'Priciest' },
    { id: 'az', label: 'A to Z' },
];

export default function BrowseView({ devices }: { devices: BrowseDevice[]; variantCount?: number }) {
    const [q, setQ] = useState('');
    const [shapes, setShapes] = useState<string[]>([]);
    const [band, setBand] = useState<string | null>(null);
    const [os, setOs] = useState<string | null>(null);
    const [brand, setBrand] = useState('');
    const [sort, setSort] = useState('new');

    const osOptions = useMemo(() => {
        const n = new Map<string, number>();
        for (const d of devices) if (d.os) n.set(d.os.toLowerCase(), (n.get(d.os.toLowerCase()) ?? 0) + 1);
        return [...n.entries()].filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]).map(([k]) => k);
    }, [devices]);
    const brands = useMemo(() => [...new Set(devices.map((d) => d.brand).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b)), [devices]);

    const list = useMemo(() => {
        const term = q.trim().toLowerCase();
        const bandDef = PRICE_BANDS.find((b) => b.id === band);
        const out = devices.filter((d) =>
            (!term || `${d.brand} ${d.name} ${d.chip ?? ''}`.toLowerCase().includes(term)) &&
            (!shapes.length || shapes.includes((d.shape ?? '').toLowerCase())) &&
            (!bandDef || (d.price ? bandDef.test(d.price) : false)) &&
            (!os || (d.os ?? '').toLowerCase() === os) &&
            (!brand || d.brand === brand),
        );
        const price = (d: BrowseDevice) => d.price ?? Infinity;
        out.sort((a, b) =>
            sort === 'cheap' ? price(a) - price(b) :
            sort === 'dear' ? (b.price ?? -1) - (a.price ?? -1) :
            sort === 'az' ? a.name.localeCompare(b.name) :
            sort === 'old' ? (a.released ?? Infinity) - (b.released ?? Infinity) :
            (b.released ?? 0) - (a.released ?? 0),
        );
        return out;
    }, [devices, q, shapes, band, os, brand, sort]);

    const active = !!(q || shapes.length || band || os || brand);
    const reset = () => { setQ(''); setShapes([]); setBand(null); setOs(null); setBrand(''); };
    const toggleShape = (s: string) => { setShapes((cur) => (cur[0] === s ? [] : [s])); };

    return (
        <div>
            <div className="px-5 md:px-12">
                <div className="max-w-[1400px] mx-auto">
                    <PageHeader
                        lead="Console"
                        accent="Vault"
                        subtitle="The complete archive of handheld gaming history. Filter by shape, price and operating system, then sort by what matters to you."
                    />
                </div>
            </div>

            {/* Filters: all visible, sticky under the site header */}
            <div className="sticky top-0 z-30 bg-surface-page border-y border-line px-5 md:px-12 py-4">
                <div className="max-w-[1400px] mx-auto flex flex-col gap-3">
                    <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                        <label className="flex-1 flex flex-col gap-1.5">
                            <span className="font-mono text-ds-caption text-fg-muted">Search</span>
                            <span className="relative">
                                <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-muted" aria-hidden />
                                <input
                                    value={q}
                                    onChange={(e) => { setQ(e.target.value); }}
                                    placeholder="Name, brand or chip"
                                    className="h-10 w-full bg-surface-raised border border-line pl-9 pr-3 text-ds-body text-fg placeholder:text-fg-muted focus:outline-none focus:border-page transition-colors duration-150"
                                />
                            </span>
                        </label>
                        <div className="grid grid-cols-2 gap-3 sm:w-[340px]">
                            <Select label="Brand" value={brand} onChange={(e) => setBrand(e.target.value)} options={[{ value: '', label: 'All brands' }, ...brands.map((b) => ({ value: b, label: b }))]} />
                            <Select label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)} options={SORTS.map((s) => ({ value: s.id, label: s.label }))} />
                        </div>
                    </div>
                    <div className="flex items-center gap-2 overflow-x-auto -mx-5 px-5 md:mx-0 md:px-0 md:flex-wrap pb-1 md:pb-0 [scrollbar-width:none]">
                        {SHAPES.map((s) => <Chip key={s} className="shrink-0 inline-flex items-center gap-2 whitespace-nowrap" selected={shapes.includes(s.toLowerCase())} onClick={() => toggleShape(s.toLowerCase())}><span aria-hidden className={`w-2 h-2 ${SHAPE_COLOR[s.toLowerCase()]}`} />{s}</Chip>)}
                        <span className="w-px h-6 bg-line mx-1 shrink-0" aria-hidden />
                        {PRICE_BANDS.map((b) => <Chip key={b.id} className="shrink-0 whitespace-nowrap" selected={band === b.id} onClick={() => { setBand(band === b.id ? null : b.id); }}>{b.label}</Chip>)}
                        <span className="w-px h-6 bg-line mx-1 shrink-0" aria-hidden />
                        {osOptions.map((o) => <Chip key={o} className="shrink-0 whitespace-nowrap" selected={os === o} onClick={() => { setOs(os === o ? null : o); }}>{osLabel(o)}</Chip>)}
                    </div>
                    <div className="flex items-center gap-4 font-mono text-ds-label text-fg-muted" aria-live="polite">
                        <span><span className="text-fg">{list.length}</span> of {devices.length} handhelds</span>
                        {active && <button type="button" onClick={reset} className="text-page hover:text-fg underline underline-offset-4 transition-colors duration-150">Clear filters</button>}
                    </div>
                </div>
            </div>

            {/* Results */}
            <section className="px-5 md:px-12 py-8" aria-label="Handhelds">
                <div className="max-w-[1400px] mx-auto">
                    {list.length === 0 ? (
                        <Box className="flex flex-col sm:flex-row items-center gap-6 px-6 py-12 justify-center">
                            <Bit size={110} />
                            <div>
                                <p className="font-pixel text-ds-title text-fg">Nothing matches all of that.</p>
                                <p className="mt-2 text-ds-body text-fg-secondary">Try fewer filters.</p>
                                <Button className="mt-4" onClick={reset}>Clear filters</Button>
                            </div>
                        </Box>
                    ) : (
                        <>
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4 md:gap-6">
                                {list.map((d, i) => <DeviceCard key={d.slug} d={d} priority={i < 6} />)}
                            </div>
                        </>
                    )}
                </div>
            </section>
        </div>
    );
}
