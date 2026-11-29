'use client';
import { useState } from 'react';
import { Gamepad2, Search, Cpu } from 'lucide-react';
import { PageHeader, SectionTitle, Button, Box, Chip, Tag, Tabs, Input, Dropdown, SpecGroup } from '../../components/ds';

/* The living reference for the design system. Every token and base component shows here,
 * drawn with the real code, so this page is always what the site actually uses.
 * Decisions and reasoning: the "Design system" doc (Nov 2026). */

const PAGES = [
    { key: 'home', name: 'Home', lead: 'Welcome to', accent: 'the Circuit', hex: '#8b5cf6' },
    { key: 'vault', name: 'Console Vault', lead: 'Console', accent: 'Vault', hex: '#22d3ee' },
    { key: 'best', name: 'Best of', lead: 'Best', accent: 'Of', hex: '#facc15' },
    { key: 'fabricators', name: 'Fabricators', lead: 'The', accent: 'Fabricators', hex: '#34d399' },
    { key: 'vs', name: 'VS Mode', lead: 'VS', accent: 'Mode', hex: '#3b82f6 / #ef4444' },
    { key: 'news', name: 'News', lead: 'Circuit', accent: 'News', hex: '#fb923c' },
] as const;

const SURFACES = [
    ['surface-page', '#0a0a0c', 'Page background', 'bg-surface-page'],
    ['surface-card', '#111114', 'Cards, boxes, panels', 'bg-surface-card'],
    ['surface-raised', '#17171b', 'Image tiles, inputs, inner rows', 'bg-surface-raised'],
    ['line', 'white 12%', 'Every 1px border', 'bg-line'],
    ['line-strong', 'white 24%', 'Dividers that must show', 'bg-line-strong'],
    ['fg', '#f4f4f5', 'Headings, names, values', 'bg-fg'],
    ['fg-secondary', '#a1a1aa', 'Reading text, subtitles', 'bg-fg-secondary'],
    ['fg-muted', '#71717a', 'Brands, captions, hints', 'bg-fg-muted'],
    ['status-success', '#34d399', 'In stock, good emulation', 'bg-status-success'],
    ['status-warning', '#ffb020', 'Beta, rumours, missing data', 'bg-status-warning'],
    ['status-error', '#ff4d5e', 'Errors, discontinued, delete', 'bg-status-error'],
] as const;

const TYPE = [
    ['ds-display', 'Press Start 2P · 40/1.25 (24 on phones)', 'Page title', 'font-pixel text-ds-display-sm md:text-ds-display', 'Console Vault'],
    ['ds-title', 'Press Start 2P · 16/1.5', 'Section titles', 'font-pixel text-ds-title', 'Top picks'],
    ['ds-number', 'Geist 700 · 40/1', 'Big stats, scores', 'font-sans text-ds-number', '462'],
    ['ds-heading', 'Geist 600 · 20/1.3', 'Card and group headings', 'font-sans text-ds-heading', 'Retroid Pocket 6'],
    ['ds-body-lg', 'Geist 400 · 18/1.55', 'Subtitles, intros', 'font-sans text-ds-body-lg text-fg-secondary', 'Every handheld, every spec, side by side.'],
    ['ds-body', 'Geist 400 · 16/1.55', 'Reading text, tables', 'font-sans text-ds-body text-fg-secondary', 'A 6 inch OLED screen and Snapdragon 8 Gen 2 make it one of the strongest Android handhelds.'],
    ['ds-label', 'Geist Mono 500 · 13/1.4', 'Buttons, nav, spec labels', 'font-mono text-ds-label', 'SCREEN SIZE'],
    ['ds-caption', 'Geist Mono 400 · 12/1.4', 'Brands, dates, footnotes', 'font-mono text-ds-caption text-fg-muted', 'Retroid · Released Oct 2025'],
] as const;

const SPACE = [4, 8, 12, 16, 24, 32, 48, 64, 96];

const DONTS = [
    'Rounded corners or pills. Every corner is sharp.',
    'Shadows, blur or glass. Depth comes from the three surfaces.',
    'Gradients, except the second word of a page title.',
    'Text smaller than 12px, or a size that is not in the scale.',
    'Page colour outside the page header and the site header. Buttons, chips and inputs stay neutral.',
    'Hand-made buttons. Use Button, main or outline.',
    'Raw hex values in components. Use the token names.',
];

export default function DesignSystemPage() {
    const [page, setPage] = useState<(typeof PAGES)[number]['key']>('vault');
    const [chips, setChips] = useState<string[]>(['Android']);
    const [sort, setSort] = useState('new');
    const current = PAGES.find((p) => p.key === page)!;
    const toggle = (c: string) => setChips((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c]));

    return (
        <main data-page={page} className="min-h-screen bg-surface-page text-fg font-sans pb-24">
            <div className="mx-auto max-w-[1400px] px-5 md:px-12">
                <PageHeader
                    lead="Design"
                    accent="System"
                    subtitle="The rules and building blocks every page of The Retro Circuit uses. Everything below is drawn with the real code, so it always matches the site."
                />

                {/* Page colour switcher: drives the page header and the colour samples. */}
                <Box className="p-4 md:p-5 mb-16 flex flex-wrap items-center gap-3">
                    <span className="font-mono text-ds-label text-fg-muted mr-2">Preview as</span>
                    {PAGES.map((p) => (
                        <Chip key={p.key} selected={page === p.key} onClick={() => setPage(p.key)}>{p.name}</Chip>
                    ))}
                </Box>

                <section className="mb-20" aria-labelledby="principles">
                    <SectionTitle id="principles">Principles</SectionTitle>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        {[
                            ['Calm by default', 'Dark background, flat surfaces, lots of space. Most of a page is plain and quiet.'],
                            ['Retro in a few places', 'The pixel font, the cursor, the page colour and Bit are the fun parts. The page colour lives only in the header.'],
                            ['One way to do each thing', 'One header, one button, one box. If two pages show the same thing, they show it the same way.'],
                            ['Sentence case', 'Every label, button, tag and title is written in sentence case, pixel titles included. Nothing is forced to capitals.'],
                        ].map(([t, d]) => (
                            <Box key={t} className="p-5">
                                <h3 className="text-ds-heading mb-2">{t}</h3>
                                <p className="text-ds-body text-fg-secondary">{d}</p>
                            </Box>
                        ))}
                    </div>
                </section>

                <section className="mb-20" aria-labelledby="colour">
                    <SectionTitle id="colour" aside="page colour only in headers">Colour</SectionTitle>
                    <h3 className="text-ds-heading mb-4">Page colours</h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-10">
                        {PAGES.map((p) => (
                            <button key={p.key} type="button" onClick={() => setPage(p.key)} data-page={p.key}
                                className={`text-left border ${page === p.key ? 'border-fg' : 'border-line'} bg-surface-card focus-visible:outline focus-visible:outline-2 focus-visible:outline-page`}>
                                <div className="h-20 bg-gradient-to-r from-page to-page-2" />
                                <div className="p-3">
                                    <div className="text-ds-body font-semibold">{p.name}</div>
                                    <div className="font-mono text-ds-caption text-fg-muted">{p.hex}</div>
                                </div>
                            </button>
                        ))}
                    </div>
                    <h3 className="text-ds-heading mb-4">Surfaces, lines, text and status</h3>
                    <div className="border border-line">
                        {SURFACES.map(([name, val, job, cls]) => (
                            <div key={name} className="grid grid-cols-[48px_minmax(0,1fr)] md:grid-cols-[48px_200px_140px_minmax(0,1fr)] items-center gap-x-4 gap-y-1 px-4 py-3 border-b border-line last:border-b-0 bg-surface-card">
                                <span className={`h-8 w-12 border border-line ${cls} row-span-2 md:row-span-1`} />
                                <code className="font-mono text-ds-label text-fg">{name}</code>
                                <span className="font-mono text-ds-caption text-fg-muted">{val}</span>
                                <span className="text-ds-body text-fg-secondary hidden md:block">{job}</span>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="mb-20" aria-labelledby="type">
                    <SectionTitle id="type" aside="16px base · nothing under 12px">Type</SectionTitle>
                    <div className="border border-line">
                        {TYPE.map(([token, spec, use, cls, sample]) => (
                            <div key={token} className="grid md:grid-cols-[240px_minmax(0,1fr)] gap-3 md:gap-8 px-4 md:px-6 py-6 border-b border-line last:border-b-0 bg-surface-card">
                                <div>
                                    <code className="font-mono text-ds-label text-fg">{token}</code>
                                    <div className="font-mono text-ds-caption text-fg-muted mt-1">{spec}</div>
                                    <div className="text-ds-caption text-fg-muted">{use}</div>
                                </div>
                                <div className={`${cls} min-w-0 break-words`}>{sample}</div>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="mb-20" aria-labelledby="space">
                    <SectionTitle id="space" aside="8px base · page up to 1400px">Space and shape</SectionTitle>
                    <div className="grid gap-4 lg:grid-cols-2">
                        <Box className="p-5">
                            <h3 className="text-ds-heading mb-4">Spacing steps</h3>
                            <div className="space-y-2">
                                {SPACE.map((s) => (
                                    <div key={s} className="flex items-center gap-4">
                                        <span className="w-12 font-mono text-ds-caption text-fg-muted text-right">{s}px</span>
                                        <span className="h-3 bg-fg-muted" style={{ width: s * 3 }} />
                                    </div>
                                ))}
                            </div>
                        </Box>
                        <Box className="p-5">
                            <h3 className="text-ds-heading mb-4">Shape and depth</h3>
                            <div className="grid grid-cols-3 gap-3 mb-4">
                                <div className="h-20 bg-surface-page border border-line flex items-end p-2 font-mono text-ds-caption text-fg-muted">page</div>
                                <div className="h-20 bg-surface-card border border-line flex items-end p-2 font-mono text-ds-caption text-fg-muted">card</div>
                                <div className="h-20 bg-surface-raised border border-line flex items-end p-2 font-mono text-ds-caption text-fg-muted">raised</div>
                            </div>
                            <ul className="text-ds-body text-fg-secondary space-y-1">
                                <li>Corners: 0px everywhere.</li>
                                <li>Borders: 1px in line. Hover makes it lighter.</li>
                                <li>Depth: the three surfaces only. No shadows, blur or glass.</li>
                                <li>Motion: 150ms ease-out, 2px lift on hover, off for reduced motion.</li>
                            </ul>
                        </Box>
                    </div>
                </section>

                <section className="mb-20" aria-labelledby="components">
                    <SectionTitle id="components">Components</SectionTitle>
                    <div className="grid gap-4 lg:grid-cols-2">
                        <Box className="p-5">
                            <h3 className="text-ds-heading mb-1">Button</h3>
                            <p className="text-ds-caption font-mono text-fg-muted mb-4">Two kinds only. 40px tall everywhere.</p>
                            <div className="flex flex-wrap gap-3">
                                <Button>Browse all</Button>
                                <Button kind="outline">Compare two</Button>
                                <Button kind="outline"><Search size={16} strokeWidth={1.5} /> Search</Button>
                                <Button disabled>Disabled</Button>
                            </div>
                        </Box>
                        <Box className="p-5">
                            <h3 className="text-ds-heading mb-1">Chip and Tag</h3>
                            <p className="text-ds-caption font-mono text-fg-muted mb-4">Chips filter and toggle. Tags only label.</p>
                            <div className="flex flex-wrap gap-2 mb-4">
                                {['Android', 'Linux', 'Under $200', 'OLED', 'Clamshell'].map((c) => (
                                    <Chip key={c} selected={chips.includes(c)} onClick={() => toggle(c)}>{c}</Chip>
                                ))}
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <Tag>Android 14</Tag><Tag>New</Tag><Tag tone="success">In stock</Tag><Tag tone="warning">Rumoured</Tag><Tag tone="error">Discontinued</Tag>
                            </div>
                        </Box>
                        <Box className="p-5">
                            <h3 className="text-ds-heading mb-1">Input and Dropdown</h3>
                            <p className="text-ds-caption font-mono text-fg-muted mb-4">Raised surface, lighter border on focus.</p>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Input label="Search" placeholder="Retroid, Anbernic..." />
                                <Dropdown label="Sort by" value={sort} onChange={setSort} options={[{ value: 'new', label: 'Newest' }, { value: 'price', label: 'Price, low to high' }, { value: 'score', label: 'Circuit Score' }]} />
                            </div>
                        </Box>
                        <Box className="p-5">
                            <h3 className="text-ds-heading mb-1">Tabs</h3>
                            <p className="text-ds-caption font-mono text-fg-muted mb-2">White underline on the active tab.</p>
                            <Tabs tabs={[
                                { label: 'Overview', content: <p className="text-ds-body text-fg-secondary">The short take, key stats and where to buy.</p> },
                                { label: 'Specs', content: <p className="text-ds-body text-fg-secondary">Every spec, grouped and foldable.</p> },
                                { label: 'Emulation', content: <p className="text-ds-body text-fg-secondary">What runs well, system by system.</p> },
                            ]} />
                        </Box>
                        <div>
                            <h3 className="text-ds-heading mb-1">Box</h3>
                            <p className="text-ds-caption font-mono text-fg-muted mb-4">The card surface. Hover this one.</p>
                            <Box interactive className="p-5 flex items-center gap-4">
                                <span className="h-14 w-14 shrink-0 bg-surface-raised border border-line flex items-center justify-center text-fg-secondary"><Gamepad2 size={20} strokeWidth={1.5} /></span>
                                <div className="min-w-0">
                                    <div className="font-mono text-ds-caption text-fg-muted">Retroid</div>
                                    <div className="text-ds-heading">Pocket 6</div>
                                </div>
                                <div className="ml-auto text-right">
                                    <div className="text-ds-number text-fg">87</div>
                                    <div className="font-mono text-ds-caption text-fg-muted">Circuit Score</div>
                                </div>
                            </Box>
                            <p className="mt-3 text-ds-caption font-mono text-fg-muted">The console card is parked and will be designed separately.</p>
                        </div>
                        <div>
                            <h3 className="text-ds-heading mb-1">SpecGroup</h3>
                            <p className="text-ds-caption font-mono text-fg-muted mb-4">Foldable spec rows, open by default.</p>
                            <SpecGroup title="Silicon" rows={[
                                ['Chip', <span key="c" className="inline-flex items-center gap-2"><Cpu size={16} strokeWidth={1.5} className="text-fg-muted" /> Snapdragon 8 Gen 2</span>],
                                ['RAM', '8 GB LPDDR5X'],
                                ['Storage', '128 GB UFS 4.0'],
                            ]} />
                        </div>
                    </div>
                </section>

                <section aria-labelledby="donts">
                    <SectionTitle id="donts">Never</SectionTitle>
                    <Box className="p-5">
                        <ul className="grid gap-x-8 gap-y-2 md:grid-cols-2 text-ds-body text-fg-secondary">
                            {DONTS.map((d) => <li key={d} className="flex gap-3"><span className="text-status-error font-mono">×</span>{d}</li>)}
                        </ul>
                    </Box>
                    <p className="mt-6 font-mono text-ds-caption text-fg-muted">Showing the {current.name} colour. Icons: lucide, 16 or 20px, 1.5 stroke.</p>
                </section>
            </div>
        </main>
    );
}
