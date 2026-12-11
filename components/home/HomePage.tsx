import Link from '../ui/HoverPrefetchLink';
import { ArrowRight } from 'lucide-react';
import type { ConsoleDetails, Manufacturer } from '../../lib/types';
import DeviceCard from '../browse-v2/DeviceCard';
import BrandCard from '../fabricator/BrandCard';
import { Tag } from '../ds';
import { toCard } from '../../lib/consoles/similar';
import { INDEXABLE_ARENA_SIDES } from '../../lib/arena/indexable';
import { BEST_OF_COLLECTIONS } from '../../lib/bestof/collections';
import { brandColor, brandTagline } from '../../lib/brand/theme';

/* The homepage, rebuilt on the design system (2026-11-29) in the same language as the
 * console and brand pages: centred gradient title, tags, a coloured strip of tiles, then
 * sections with pixel titles. Server-rendered and static; every link is in the HTML.
 *
 * Kept from the live homepage: "Welcome to the Circuit", Browse consoles, the newest
 * handhelds, the Finder, head-to-head comparisons. Dropped: the newsletter (nobody
 * subscribed) and the "System online" badge. */

const H2 = ({ id, children, href, more }: { id: string; children: React.ReactNode; href?: string; more?: string }) => (
    <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
        <h2 id={id} className="font-pixel text-ds-title text-fg">{children}</h2>
        {href && (
            <Link href={href} className="inline-flex items-center gap-1.5 font-mono text-ds-caption text-fg-muted hover:text-fg transition-colors">
                {more} <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
            </Link>
        )}
    </div>
);

interface Props {
    consoles: ConsoleDetails[];
    brands: Manufacturer[];
}

// "Pocket vs Pocket VERT" means nothing on its own: lead with the brand unless the name already does.
const fullName = (c: ConsoleDetails) => {
    const brand = c.manufacturer?.name ?? '';
    return brand && !c.name.toLowerCase().startsWith(brand.toLowerCase()) ? `${brand} ${c.name}` : c.name;
};

export default function HomePage({ consoles, brands }: Props) {
    const bySlug = new Map(consoles.map((c) => [c.slug, c]));

    // Newest additions first.
    const latest = [...consoles]
        .sort((a, b) => String((b as any).created_at ?? '').localeCompare(String((a as any).created_at ?? '')))
        .slice(0, 4)
        .map(toCard);

    // Comparisons people search for, only where both consoles are published.
    const pairs = INDEXABLE_ARENA_SIDES
        .map(([a, b]) => [bySlug.get(a), bySlug.get(b)] as const)
        .filter((p): p is readonly [ConsoleDetails, ConsoleDetails] => !!p[0] && !!p[1])
        .slice(0, 6);

    const guides = BEST_OF_COLLECTIONS.slice(0, 4);

    // Brands with the most published handhelds.
    const counts = new Map<string, number>();
    for (const c of consoles) {
        const id = (c as any).manufacturer_id ?? c.manufacturer?.id;
        if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    const topBrands = [...brands]
        .filter((b) => (counts.get(b.id) ?? 0) > 0)
        .sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0))
        .slice(0, 4);
    const brandTotal = brands.filter((b) => (counts.get(b.id) ?? 0) > 0).length;

    const tiles: { href: string; title: string; line: string; accent: string }[] = [
        { href: '/consoles', title: 'Consoles', line: 'Every handheld, every spec', accent: 'border-t-violet-500' },
        { href: '/arena', title: 'VS Mode', line: 'Any two, side by side', accent: 'border-t-blue-500' },
        { href: '/news#rankings', title: 'Best of', line: 'Buying guides by budget and system', accent: 'border-t-yellow-400' },
        { href: '/fabricators', title: 'Fabricators', line: 'The brands behind them', accent: 'border-t-emerald-400' },
    ];

    return (
        <main data-page="home" className="w-full bg-surface-page text-fg pb-24">
            <div className="max-w-[1064px] mx-auto px-4 md:px-8">
                {/* 1. Hero */}
                <section className="pt-14 md:pt-20 pb-10 text-center" aria-labelledby="hero-title">
                    <ul className="flex flex-wrap justify-center gap-2" aria-label="The catalogue">
                        <li><Tag>{consoles.length} handhelds</Tag></li>
                        <li><Tag>{brandTotal} brands</Tag></li>
                        <li><Tag>Emulation tested per system</Tag></li>
                    </ul>
                    <h1 id="hero-title" className="mt-6 font-pixel text-ds-display-sm md:text-ds-display leading-tight">
                        Welcome to the{' '}
                        <span className="bg-gradient-to-r from-page to-page-2 bg-clip-text text-transparent">Circuit</span>
                        <span aria-hidden="true" className="ds-cursor text-page-2">_</span>
                    </h1>
                    <p className="mt-5 mx-auto max-w-[52ch] text-ds-body-lg text-fg-secondary leading-relaxed">
                        Every retro handheld, every spec, side by side. Find the one that plays what you love.
                    </p>
                    <div className="mt-8 flex flex-col sm:flex-row justify-center gap-2 sm:[&>*]:min-w-[200px]">
                        <Link href="/consoles" className="flex items-center justify-center gap-2 px-5 py-3 bg-violet-600 hover:bg-violet-500 text-white font-mono text-ds-label transition-colors">
                            Browse consoles <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
                        </Link>
                        <Link href="/finder" className="flex items-center justify-center px-5 py-3 border border-fg-muted text-fg hover:bg-fg hover:text-surface-page font-mono text-ds-label transition-colors">
                            Find my handheld: 1-minute quiz
                        </Link>
                    </div>
                </section>

                {/* 2. Where to go: the same coloured strip as the key specs */}
                <nav aria-label="Sections" className="grid grid-cols-2 md:grid-cols-4 pl-px pt-px">
                    {tiles.map((t) => (
                        <Link key={t.href} href={t.href} className={`group -ml-px -mt-px px-4 py-4 border border-line border-t-2 ${t.accent} bg-surface-card hover:bg-surface-raised transition-colors min-w-0`}>
                            <span className="flex items-center justify-between gap-2">
                                <span className="text-ds-body font-semibold text-fg">{t.title}</span>
                                <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" className="text-fg-muted group-hover:text-fg group-hover:translate-x-0.5 transition" />
                            </span>
                            <span className="mt-1 block font-mono text-ds-caption text-fg-muted">{t.line}</span>
                        </Link>
                    ))}
                </nav>

                {/* 3. Just added */}
                {latest.length > 0 && (
                    <section className="mt-16" aria-labelledby="latest">
                        <H2 id="latest" href="/consoles" more="All consoles">Just added</H2>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                            {latest.map((d, i) => <DeviceCard key={d.slug} d={d} priority={i < 4} />)}
                        </div>
                    </section>
                )}

                {/* 4. Head to head */}
                {pairs.length > 0 && (
                    <section className="mt-16 border-t border-line pt-10" aria-labelledby="vs">
                        <H2 id="vs" href="/arena" more="Open VS Mode">Popular comparisons</H2>
                        <ul className="grid grid-cols-1 md:grid-cols-2 pl-px pt-px">
                            {pairs.map(([a, b]) => (
                                <li key={`${a.slug}-${b.slug}`} className="-ml-px -mt-px">
                                    <Link href={`/arena/${[a.slug, b.slug].sort().join('-vs-')}`} className="group flex items-center gap-3 px-4 py-3.5 border border-line bg-surface-card hover:bg-surface-raised transition-colors">
                                        <span className="min-w-0 flex-1 truncate text-ds-label text-fg">
                                            {fullName(a)} <span className="font-mono text-ds-caption text-blue-400 mx-1">vs</span> {fullName(b)}
                                        </span>
                                        <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" className="shrink-0 text-fg-muted group-hover:text-fg transition-colors" />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {/* 5. The Finder */}
                <section className="mt-16 border border-line border-l-2 border-l-violet-500 bg-surface-card px-5 py-6 md:px-8 md:py-8 flex flex-col md:flex-row md:items-center gap-5 md:gap-10" aria-labelledby="finder">
                    <div className="flex-1">
                        <h2 id="finder" className="font-pixel text-ds-title text-violet-400">Not sure what to buy?</h2>
                        <p className="mt-3 max-w-[56ch] text-ds-body text-fg-secondary leading-relaxed">
                            Answer a few questions about what you want to play, your budget and the shape you like. We&apos;ll narrow the catalogue down to a short list.
                        </p>
                    </div>
                    <Link href="/finder" className="shrink-0 flex items-center justify-center gap-2 px-5 py-3 bg-violet-600 hover:bg-violet-500 text-white font-mono text-ds-label transition-colors">
                        Find my handheld: 1-minute quiz <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
                    </Link>
                </section>

                {/* 6. Buying guides */}
                <section className="mt-16 border-t border-line pt-10" aria-labelledby="guides">
                    <H2 id="guides" href="/news#rankings" more="All guides">Buying guides</H2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                        {guides.map((g) => (
                            <Link key={g.slug} href={`/best/${g.slug}`} className="group flex flex-col gap-2 border border-line border-t-2 border-t-yellow-400 bg-surface-card px-4 py-4 hover:bg-surface-raised transition-colors">
                                <span className="text-ds-label font-semibold text-fg">{g.title}</span>
                                <span className="text-ds-caption text-fg-muted leading-snug line-clamp-3">{g.description}</span>
                                <span className="mt-auto pt-2 inline-flex items-center gap-1.5 font-mono text-ds-caption text-fg-muted group-hover:text-fg transition-colors">
                                    Read the guide <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
                                </span>
                            </Link>
                        ))}
                    </div>
                </section>

                {/* 7. Brands */}
                {topBrands.length > 0 && (
                    <section className="mt-16 border-t border-line pt-10" aria-labelledby="brands">
                        <H2 id="brands" href="/fabricators" more="All brands">Top brands</H2>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                            {topBrands.map((b) => (
                                <BrandCard
                                    key={b.id}
                                    href={`/fabricators/${b.slug}`}
                                    name={b.name}
                                    tagline={brandTagline(b.description)}
                                    count={counts.get(b.id) ?? 0}
                                    color={brandColor(b.name, (b as any).brand_color)}
                                    logo={b.image_url ?? null}
                                />
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </main>
    );
}
