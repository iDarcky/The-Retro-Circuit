'use client';

import { type FC } from 'react';
import Link from '../../ui/HoverPrefetchLink';
import { Share2 } from 'lucide-react';
import { ConsoleDetails, ConsoleSpecs, ConsoleVariant, EmulationProfile } from '../../../lib/types';
import { pickBuyTarget } from '../../../lib/affiliate';
import { circuitScore, percentileOf, scorePerDollar } from '../../../lib/scoring/circuit-score';
import CircuitScoreCard, { PriceCard } from './CircuitScoreCard';
import AffiliateDisclosure from './AffiliateDisclosure';
import type { CatalogueStats } from '../../../app/actions/scoring';
import { buildVerdict, buildTags } from '../../../lib/scoring/verdict';
import { MIN_POPULATION_FOR_RANK } from '../../../lib/scoring/circuit-score';

/* The console page is where the buy / no-buy call gets made, so the fold carries the
 * four things that decide it: the device, what it costs, what it can emulate, and the
 * two actions. Everything else moves below the tab bar.
 *
 * The old layout gave 60% of the fold to an image frame the device occupied a fifth of,
 * printed the specs as right-aligned annotations beside it, and buried the price in a
 * 2x2 metrics grid. */

export interface HeroShot { id: string; url: string; alt_text: string | null; kind: string | null }

interface Props {
    consoleData: ConsoleDetails;
    specs: Partial<ConsoleSpecs> & Partial<ConsoleVariant>;
    variant?: ConsoleVariant | null;
    profile?: EmulationProfile | null;
    shots: HeroShot[];
    heroIndex: number;
    onHeroIndex: (i: number) => void;
    isPixelFallback: boolean;
    compareUrl: string;
    onShare: () => void;
    shareCopied: boolean;
    catalogueStats?: CatalogueStats;
    /** Newest still-sold device from the same brand, shown when this one is discontinued. */
    successor?: { name: string; slug: string } | null;
    /**
     * Rendered under the image, in the left column.
     *
     * The image box is short and the identity column is tall, so at anything under about
     * 1400px the fold was a small photo with a large empty rectangle beneath it. Prose is
     * the right thing to fill that with: it is the one block whose height can absorb
     * whatever the column has spare.
     */
    belowImage?: React.ReactNode;
}


const Chip: FC<{ children: React.ReactNode; tone?: 'violet' | 'cyan' | 'orange' | 'emerald' | 'plain' }> = ({ children, tone = 'plain' }) => {
    const tones = {
        violet: 'text-fg border-fg-muted',
        cyan: 'text-fg border-fg-muted',
        orange: 'text-fg border-fg-muted',
        emerald: 'text-fg border-fg-muted',
        plain: 'text-fg-secondary border-line-strong',
    };
    return (
        <span className={`inline-flex items-center gap-1.5 border px-2 py-1 font-mono text-ds-caption ${tones[tone]}`}>
            {children}
        </span>
    );
};

const ConsoleHero: FC<Props> = ({
    consoleData, specs, variant, profile, shots, heroIndex, onHeroIndex,
    isPixelFallback, compareUrl, onShare, shareCopied, catalogueStats, successor,
}) => {
    const brand = consoleData.manufacturer?.name;
    const brandSlug = consoleData.manufacturer?.slug;
    const shot = shots[Math.min(heroIndex, Math.max(shots.length - 1, 0))];

    // Street price is the one to show; launch price is the reference it is measured against.
    const street = variant?.price_avg_usd ?? null;
    const launch = variant?.price_launch_usd ?? null;
    // Street price where it exists, launch price otherwise. The old "vs MSRP" delta is
    // gone: the price card now ranks against the tier, which is the more useful read and
    // does not need both columns populated — which no variant currently is.
    const price = street ?? launch;


    /* Circuit Score and its standing. Every rank is drawn from the same reach tier, and
     * suppressed entirely when that tier holds too few published devices to mean
     * anything — a percentile over three samples is decoration, not information. */
    const score = circuitScore(profile, consoleData.setup_ease_score, consoleData.community_score);
    const tierStats = score && catalogueStats ? catalogueStats[score.reach] : undefined;
    const tierSize = tierStats?.scores.length ?? 0;

    const scorePercentile = score && tierStats?.scores.length
        ? percentileOf(score.score, tierStats.scores) : null;
    const pricePercentile = price && tierStats?.prices.length
        ? percentileOf(price, tierStats.prices) : null;
    const valuePercentile = score && price && tierStats?.values.length
        ? percentileOf(scorePerDollar(score.score, price) ?? 0, tierStats.values) : null;

    const rankable = tierSize >= MIN_POPULATION_FOR_RANK;

    const verdict = buildVerdict({
        profile,
        reach: score?.reach ?? null,
        formFactor: consoleData.form_factor,
        pricePercentile,
        tierSize,
        rankable,
    });

    const tags = buildTags({
        deviceCategory: consoleData.device_category,
        formFactor: consoleData.form_factor,
        screenInch: specs.screen_size_inch,
        screenResY: specs.screen_resolution_y,
        osFamily: specs.os_family,
        osVersion: specs.os_version,
        osText: specs.os,
        releaseDate: variant?.release_date,
        weightG: specs.weight_g,
    });

    /* A button that says "Check Price" and silently runs an Amazon search for a device
     * Amazon does not stock is worse than no button. Name the retailer, show the price we
     * hold, and mark a search as a search. */
    const dims = [specs.width_mm, specs.height_mm, specs.depth_mm].every(Boolean)
        ? `${specs.width_mm} x ${specs.height_mm} x ${specs.depth_mm} mm`
        : null;

    /* A discontinued device has nowhere to buy it, and an affiliate link that leads to a
     * dead listing or an unrelated search is worse than none. Say so, and point at the
     * current generation instead, which is what the reader actually wants. */
    const discontinued = (consoleData as any).release_status === 'discontinued';

    const buy = discontinued ? null : pickBuyTarget({
        asin: variant?.amazon_asin,
        name: consoleData.name,
        manufacturer: brand,
        links: (consoleData as any).links,
    });


    /* Six facts that answer "what is it" at a glance. The full list lives under Specifications. */
    const socName = specs.soc_name || specs.soc || specs.cpu_model || null;
    const ram = specs.ram_mb ? (specs.ram_mb >= 1024 ? `${parseFloat((specs.ram_mb / 1024).toFixed(1))} GB` : `${specs.ram_mb} MB`) : null;
    const keySpecs: [string, string | null, string | null][] = [
        ['Chip', socName, specs.soc_vendor ? String(specs.soc_vendor) : null],
        ['Screen', specs.screen_size_inch ? `${specs.screen_size_inch}"` : null, specs.display_type ? String(specs.display_type) : null],
        ['Resolution', specs.screen_resolution_x && specs.screen_resolution_y ? `${specs.screen_resolution_x} × ${specs.screen_resolution_y}` : null, null],
        ['Memory', ram, specs.storage_gb ? `${specs.storage_gb} GB storage` : null],
        ['Battery', specs.battery_capacity_mah ? `${specs.battery_capacity_mah} mAh` : specs.battery_capacity_wh ? `${specs.battery_capacity_wh} Wh` : null, null],
        ['Weight', specs.weight_g ? `${Math.round(Number(specs.weight_g))} g` : null, dims],
    ];
    const keyShown = keySpecs.filter(([, v]) => v);

    return (
        <div className="max-w-[1600px] mx-auto px-4 md:px-8 pt-6">

            {/* Breadcrumb — the brand carries the product, so it is a real link. */}
            <div className="mb-6 md:mb-8 flex items-center justify-between gap-4">
            <nav aria-label="Breadcrumb" className="min-w-0">
                <ol className="flex items-center gap-1.5 font-mono text-ds-caption overflow-hidden">
                    <li className="shrink-0">
                        <Link href="/consoles" className="text-fg-muted hover:text-fg transition-colors">Vault</Link>
                    </li>
                    {brand && brandSlug && (
                        <li className="flex items-center gap-1.5 shrink-0">
                            <span className="text-fg-muted" aria-hidden="true">&rsaquo;</span>
                            <Link href={`/fabricators/${brandSlug}`} className="text-fg-muted hover:text-fg transition-colors">{brand}</Link>
                        </li>
                    )}
                    <li className="hidden sm:flex items-center gap-1.5 min-w-0" aria-current="page">
                        <span className="text-fg-muted" aria-hidden="true">&rsaquo;</span>
                        <span className="text-fg truncate">{consoleData.name}</span>
                    </li>
                </ol>
            </nav>
                <button
                    type="button"
                    onClick={onShare}
                    aria-label="Copy link to this console"
                    className="shrink-0 inline-flex items-center gap-1.5 font-mono text-ds-caption text-fg-muted hover:text-fg transition-colors"
                >
                    <Share2 className="w-3.5 h-3.5" />
                    {shareCopied ? 'Link copied' : 'Share'}
                </button>
            </div>

            {/* Centred fold: photo, name, key specs, the decision row, the actions. */}
            <div className="max-w-[1200px] mx-auto text-center">

                {/* On a phone the name leads, then the photo; on wider screens the photo leads. */}
                <div className="flex flex-col items-center">
                <div className="order-3 md:order-1 mt-5 md:mt-0 mx-auto w-full max-w-[400px]">
                    <div className="bg-surface-raised relative w-full aspect-[4/3] border border-line flex items-center justify-center overflow-hidden">
                        {shot ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                                key={shot.url}
                                src={shot.url}
                                alt={shot.alt_text || consoleData.name}
                                fetchPriority={heroIndex === 0 ? 'high' : 'auto'}
                                decoding="async"
                                className={`max-w-[84%] max-h-[84%] object-contain ${isPixelFallback ? '[image-rendering:pixelated]' : ''}`}
                            />
                        ) : (
                            <span className="font-mono text-ds-label text-fg-muted">No photo yet</span>
                        )}
                    </div>
                    {shots.length > 1 && (
                        <ul className="mt-2 grid grid-cols-6 gap-1.5">
                            {shots.slice(0, 6).map((s, i) => (
                                <li key={s.id}>
                                    <button
                                        type="button"
                                        onClick={() => onHeroIndex(i)}
                                        aria-current={i === heroIndex}
                                        aria-label={s.alt_text || `View ${s.kind || 'image'} of ${consoleData.name}`}
                                        className={`flex aspect-square w-full items-center justify-center overflow-hidden border bg-surface-raised transition-colors ${
                                            i === heroIndex ? 'border-fg' : 'border-line hover:border-fg-muted'
                                        }`}
                                    >
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={s.url} alt="" loading="lazy" decoding="async" className="max-h-[80%] max-w-[80%] object-contain" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                {brand && (
                    brandSlug ? (
                        <Link href={`/fabricators/${brandSlug}`} className="order-1 md:order-2 md:mt-6 group inline-flex items-baseline gap-2 font-mono text-ds-label text-fg-secondary hover:text-fg transition-colors">
                            {brand}
                            <span className="text-ds-caption text-fg-muted group-hover:text-fg transition-colors">All models &rarr;</span>
                        </Link>
                    ) : (
                        <div className="order-1 md:order-2 md:mt-6 font-mono text-ds-label text-fg-secondary">{brand}</div>
                    )
                )}
                <h1 className="order-2 md:order-3 mt-3 font-pixel text-ds-display-sm md:text-ds-display text-fg leading-tight break-words">
                    {consoleData.name}
                    <span aria-hidden="true" className="ds-cursor text-page-2">_</span>
                </h1>

                <div className="order-4 mt-5 flex flex-wrap justify-center gap-1.5 md:gap-2">
                    {tags.filter(t => !/"|^\d+ g$/.test(t.label)).map(t => (
                        <Chip key={t.label} tone={t.tone}>
                            {t.dot && <span className="w-1.5 h-1.5 bg-current inline-block" aria-hidden="true" />}
                            {t.label}
                        </Chip>
                    ))}
                </div>
                </div>

                {/* Key specs, one strip */}
                {keyShown.length > 0 && (
                    <dl className={`mt-8 grid grid-cols-2 sm:grid-cols-3 ${keyShown.length >= 6 ? 'lg:grid-cols-6' : keyShown.length === 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'} border-l border-t border-line bg-surface-card text-left`}>
                        {keyShown.map(([k, v, sub]) => (
                            <div key={k} className="px-4 py-3 border-r border-b border-line min-w-0">
                                <dt className="font-mono text-ds-caption text-fg-muted">{k}</dt>
                                <dd className="mt-1 text-ds-body font-semibold text-fg truncate" title={v ?? undefined}>{v}</dd>
                                {sub && <dd className="font-mono text-ds-caption text-fg-muted truncate">{sub}</dd>}
                            </div>
                        ))}
                    </dl>
                )}

                {/* Price, score (with its parts) and the short version, side by side */}
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)] gap-3 text-left">
                    <PriceCard
                        price={price ?? null}
                        percentile={pricePercentile}
                        tierSize={tierSize}
                        medianPrice={tierStats?.medianPrice ?? null}
                        valuePercentile={valuePercentile}
                    />
                    {score ? (
                        <CircuitScoreCard
                            score={score}
                            percentile={scorePercentile}
                            tierSize={tierSize}
                            medianScore={tierStats?.medianScore ?? null}
                        />
                    ) : (
                        <div className="border border-line bg-surface-card p-4">
                            <div className="font-mono text-ds-caption text-fg-muted mb-3">Circuit Score</div>
                            <div className="text-ds-heading text-fg-muted leading-none">Untested</div>
                            <div className="font-mono text-ds-caption text-fg-muted mt-3">No graded emulation profile yet</div>
                        </div>
                    )}
                    {verdict && (
                        <div className="border border-line bg-surface-card p-4 md:col-span-2 lg:col-span-1">
                            <div className="font-mono text-ds-caption text-fg-muted mb-3">The short version</div>
                            <p className="text-ds-body text-fg leading-relaxed m-0">{verdict}</p>
                        </div>
                    )}
                </div>

                {/* Actions. Comparing is what the site is for, so it leads. */}
                <div className="mt-6 mx-auto max-w-[640px] flex flex-wrap items-stretch justify-center gap-2">
                    <Link
                        href={compareUrl}
                        className="flex-1 min-w-[180px] flex items-center justify-center gap-2 px-4 py-3 bg-fg hover:bg-fg-secondary text-surface-page font-mono text-ds-label transition-colors"
                    >
                        Compare in VS Mode
                    </Link>
                    {discontinued && (
                        <div className="flex-1 min-w-[180px] flex flex-col items-center justify-center px-4 py-2.5 border border-dashed border-line-strong text-fg-muted font-mono text-ds-label">
                            <span>Discontinued</span>
                            <span className="text-ds-caption opacity-70 mt-0.5">no longer sold new</span>
                        </div>
                    )}
                    {buy && (
                        <a
                            href={buy.url}
                            target="_blank"
                            rel="noopener noreferrer sponsored"
                            className={`flex-1 min-w-[180px] flex items-center justify-center gap-2 px-4 py-3 font-mono text-ds-label transition-colors ${
                                buy.confidence === 'direct'
                                    ? 'border border-fg-muted text-fg hover:bg-fg hover:text-surface-page'
                                    : 'border border-dashed border-line-strong text-fg-secondary hover:border-fg hover:text-fg'
                            }`}
                        >
                            {buy.confidence === 'direct' ? `Buy on ${buy.vendor}` : `Search ${buy.vendor}`}
                            {price ? <span className="opacity-70">· ${price}</span> : null}
                        </a>
                    )}
                </div>

                {buy && <AffiliateDisclosure className="mt-3" />}
                {discontinued && successor && (
                    <Link
                        href={`/consoles/${successor.slug}`}
                        className="group mt-3 mx-auto max-w-[640px] flex items-center justify-between gap-3 border border-line px-4 py-3 text-left hover:border-fg-muted hover:bg-surface-raised transition-colors"
                    >
                        <span className="min-w-0">
                            <span className="block font-mono text-ds-caption text-fg-muted mb-1">Current model</span>
                            <span className="block font-mono text-ds-label text-fg truncate">{successor.name}</span>
                        </span>
                        <span className="font-mono text-ds-caption text-fg shrink-0">View &rarr;</span>
                    </Link>
                )}
            </div>
        </div>
    );
};

export default ConsoleHero;
