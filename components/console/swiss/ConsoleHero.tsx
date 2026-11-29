'use client';

import { useRef, type FC } from 'react';
import Link from '../../ui/HoverPrefetchLink';
import { Share2, ChevronLeft, ChevronRight } from 'lucide-react';
import { ConsoleDetails, ConsoleSpecs, ConsoleVariant, EmulationProfile } from '../../../lib/types';
import { pickBuyTarget } from '../../../lib/affiliate';
import {
    circuitScore, percentileOf, bandOf, BAND_LABELS, MIN_POPULATION_FOR_RANK,
} from '../../../lib/scoring/circuit-score';
import AffiliateDisclosure from './AffiliateDisclosure';
import type { CatalogueStats } from '../../../app/actions/scoring';
import { variantLabel } from '../../../lib/variants/label';

/* The console page fold, centred.
 *
 * Phone order: brand and name, photo, then the buy panel. Wider screens put the photo first.
 * The buy panel holds the three things the decision turns on (configuration, price,
 * Circuit Score) next to the two actions, so they are on screen together. Six key specs
 * follow; everything else lives in the tabs below. */

export interface HeroShot { id: string; url: string; alt_text: string | null; kind: string | null }

interface Props {
    consoleData: ConsoleDetails;
    specs: Partial<ConsoleSpecs> & Partial<ConsoleVariant>;
    variant?: ConsoleVariant | null;
    variants: ConsoleVariant[];
    onVariant: (id: string) => void;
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
}

const OS_LABEL: Record<string, string> = {
    android: 'Android', linux: 'Linux', windows: 'Windows', steamos: 'SteamOS', proprietary: 'Own OS', other: 'Other OS',
};
const CATEGORY_LABEL: Record<string, string> = { pc_gaming: 'PC handheld', fpga: 'FPGA', legacy: 'Classic' };
const cap = (v: string) => v.charAt(0).toUpperCase() + v.slice(1).toLowerCase();
const priceOf = (v?: Partial<ConsoleVariant> | null): number | null => {
    const p = v?.price_avg_usd ?? v?.price_launch_usd ?? null;
    return typeof p === 'number' && p > 0 ? p : null;
};

/** Photo with arrows, a counter and swipe. With one photo it is just the photo. */
const Photo: FC<{
    shots: HeroShot[]; index: number; onIndex: (i: number) => void; name: string; pixel: boolean;
}> = ({ shots, index, onIndex, name, pixel }) => {
    const n = shots.length;
    const i = Math.min(index, Math.max(n - 1, 0));
    const shot = shots[i];
    const startX = useRef<number | null>(null);
    const go = (d: number) => onIndex((i + d + n) % n);

    return (
        <div
            className="relative w-full aspect-[4/3] bg-surface-raised border border-line flex items-center justify-center overflow-hidden select-none"
            onTouchStart={(e) => { startX.current = e.touches[0].clientX; }}
            onTouchEnd={(e) => {
                if (startX.current === null || n < 2) return;
                const dx = e.changedTouches[0].clientX - startX.current;
                if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
                startX.current = null;
            }}
        >
            {shot ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                    key={shot.url}
                    src={shot.url}
                    alt={shot.alt_text || name}
                    fetchPriority={i === 0 ? 'high' : 'auto'}
                    decoding="async"
                    draggable={false}
                    className={`max-w-[84%] max-h-[84%] object-contain ${pixel ? '[image-rendering:pixelated]' : ''}`}
                />
            ) : (
                <span className="font-mono text-ds-label text-fg-muted">No photo yet</span>
            )}
            {n > 1 && (
                <>
                    <button type="button" onClick={() => go(-1)} aria-label="Previous photo"
                        className="absolute left-2 top-1/2 -translate-y-1/2 h-9 w-9 flex items-center justify-center border border-line bg-surface-page/80 text-fg-secondary hover:text-fg hover:border-fg-muted transition-colors">
                        <ChevronLeft size={18} strokeWidth={1.5} />
                    </button>
                    <button type="button" onClick={() => go(1)} aria-label="Next photo"
                        className="absolute right-2 top-1/2 -translate-y-1/2 h-9 w-9 flex items-center justify-center border border-line bg-surface-page/80 text-fg-secondary hover:text-fg hover:border-fg-muted transition-colors">
                        <ChevronRight size={18} strokeWidth={1.5} />
                    </button>
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5" aria-hidden="true">
                        {shots.map((s, k) => (
                            <span key={s.id} className={`h-1.5 w-4 ${k === i ? 'bg-fg' : 'bg-line-strong'}`} />
                        ))}
                    </div>
                    <span className="sr-only" aria-live="polite">Photo {i + 1} of {n}</span>
                </>
            )}
        </div>
    );
};

const ConsoleHero: FC<Props> = ({
    consoleData, specs, variant, variants, onVariant, profile, shots, heroIndex, onHeroIndex,
    isPixelFallback, compareUrl, onShare, shareCopied, catalogueStats, successor,
}) => {
    const brand = consoleData.manufacturer?.name;
    const brandSlug = consoleData.manufacturer?.slug;
    const price = priceOf(variant);

    /* Circuit Score and where it stands. Ranks are suppressed when the tier holds too few
     * published devices for a percentile to mean anything. */
    const score = circuitScore(profile, consoleData.setup_ease_score, consoleData.community_score);
    const tierStats = score && catalogueStats ? catalogueStats[score.reach] : undefined;
    const tierSize = tierStats?.scores.length ?? 0;
    const rankable = tierSize >= MIN_POPULATION_FOR_RANK;
    const scorePct = score && rankable && tierStats ? percentileOf(score.score, tierStats.scores) : null;
    const pricePct = price && rankable && tierStats?.prices.length ? percentileOf(price, tierStats.prices) : null;
    const priceBand = pricePct !== null ? bandOf(1 - pricePct) : null;

    // One plain line instead of a row of chips: shape, system, year.
    const year = variant?.release_date ? String(variant.release_date).slice(0, 4) : null;
    const os = specs.os_family
        ? [OS_LABEL[specs.os_family] ?? cap(specs.os_family), specs.os_version].filter(Boolean).join(' ')
        : (specs.os ? String(specs.os) : null);
    const meta = [
        CATEGORY_LABEL[String(consoleData.device_category ?? '')] ?? null,
        consoleData.form_factor ? cap(String(consoleData.form_factor)) : null,
        os,
        year,
    ].filter(Boolean).join(' · ');

    // Six facts that say what it is. The full list is under Specifications.
    const dims = [specs.width_mm, specs.height_mm, specs.depth_mm].every(Boolean)
        ? `${specs.width_mm} × ${specs.height_mm} × ${specs.depth_mm} mm` : null;
    const ram = specs.ram_mb ? (specs.ram_mb >= 1024 ? `${parseFloat((specs.ram_mb / 1024).toFixed(1))} GB` : `${specs.ram_mb} MB`) : null;
    const keySpecs: [string, string | null, string | null][] = [
        ['Chip', specs.soc_name || specs.soc || specs.cpu_model || null, specs.soc_vendor ? String(specs.soc_vendor) : null],
        ['Screen', specs.screen_size_inch ? `${specs.screen_size_inch}"` : null, specs.display_type ? String(specs.display_type) : null],
        ['Resolution', specs.screen_resolution_x && specs.screen_resolution_y ? `${specs.screen_resolution_x} × ${specs.screen_resolution_y}` : null, null],
        ['Memory', ram, specs.storage_gb ? `${specs.storage_gb} GB storage` : null],
        ['Battery', specs.battery_capacity_mah ? `${specs.battery_capacity_mah} mAh` : specs.battery_capacity_wh ? `${specs.battery_capacity_wh} Wh` : null, null],
        ['Weight', specs.weight_g ? `${Math.round(Number(specs.weight_g))} g` : null, dims],
    ];
    const keyShown = keySpecs.filter(([, v]) => v);

    /* A discontinued device has nowhere to buy it; say so and point at the current model. */
    const discontinued = (consoleData as any).release_status === 'discontinued';
    const buy = discontinued ? null : pickBuyTarget({
        asin: variant?.amazon_asin,
        name: consoleData.name,
        manufacturer: brand,
        links: (consoleData as any).links,
    });

    const nameBlock = (
        <>
            {brand && (
                brandSlug ? (
                    <Link href={`/fabricators/${brandSlug}`} className="group inline-flex items-baseline gap-2 font-mono text-ds-label text-fg-secondary hover:text-fg transition-colors">
                        {brand}
                        <span className="text-ds-caption text-fg-muted group-hover:text-fg transition-colors">All models &rarr;</span>
                    </Link>
                ) : (
                    <div className="font-mono text-ds-label text-fg-secondary">{brand}</div>
                )
            )}
            <h1 className="mt-3 font-pixel text-ds-display-sm md:text-ds-display text-fg leading-tight break-words">
                {consoleData.name}
                <span aria-hidden="true" className="ds-cursor text-page-2">_</span>
            </h1>
            {meta && <p className="mt-3 font-mono text-ds-label text-fg-muted">{meta}</p>}
        </>
    );

    return (
        <div className="max-w-[1600px] mx-auto px-4 md:px-8 pt-6">

            {/* Breadcrumb, with Share at the far end of the same line. */}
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

            <div className="max-w-[1000px] mx-auto text-center">
                {/* Phone: name first. */}
                <div className="md:hidden mb-5">{nameBlock}</div>

                <div className="mx-auto w-full max-w-[400px]">
                    <Photo shots={shots} index={heroIndex} onIndex={onHeroIndex} name={consoleData.name} pixel={isPixelFallback} />
                </div>

                {/* Wider screens: name under the photo. */}
                <div className="hidden md:block mt-6">{nameBlock}</div>

                {/* Buy panel: configuration, price, score, actions. */}
                <div className="mt-6 border border-line bg-surface-card text-left">
                    {variants.length > 1 && (
                        <div className="px-4 py-3 border-b border-line">
                            <div className="font-mono text-ds-caption text-fg-muted mb-2">Configuration</div>
                            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Configuration">
                                {variants.map((v) => {
                                    const on = v.id === variant?.id;
                                    const p = priceOf(v);
                                    return (
                                        <button
                                            key={v.id}
                                            type="button"
                                            role="radio"
                                            aria-checked={on}
                                            onClick={() => onVariant(v.id)}
                                            className={`px-3 py-2 border font-mono text-ds-label transition-colors ${
                                                on ? 'border-fg text-fg bg-surface-raised' : 'border-line text-fg-secondary hover:border-fg-muted hover:text-fg'
                                            }`}
                                        >
                                            {variantLabel(v.variant_name)}
                                            {p ? <span className="ml-2 text-fg-muted">${p}</span> : null}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)]">
                        {/* Price */}
                        <div className="px-4 py-4 border-b lg:border-b-0 sm:border-r border-line">
                            <div className="font-mono text-ds-caption text-fg-muted">Price</div>
                            <div className="mt-2 text-ds-number text-fg leading-none tabular-nums">{price ? `$${price}` : 'Not known'}</div>
                            <div className="mt-3 font-mono text-ds-caption text-fg-muted">
                                {priceBand !== null
                                    ? <>{BAND_LABELS[priceBand]} for its tier{tierStats?.medianPrice ? <> · median ${tierStats.medianPrice}</> : null}</>
                                    : price ? 'Not enough devices in its tier to compare' : 'No price recorded yet'}
                            </div>
                        </div>

                        {/* Circuit Score, with its three parts */}
                        <div className="px-4 py-4 border-b lg:border-b-0 lg:border-r border-line">
                            <div className="flex items-baseline justify-between gap-2">
                                <span className="font-mono text-ds-caption text-fg-muted">Circuit Score</span>
                                {score && scorePct !== null && (
                                    <span className="font-mono text-ds-caption text-fg">
                                        Top {Math.max(1, Math.round((1 - scorePct) * 100))}% of tier {score.reach}
                                    </span>
                                )}
                            </div>
                            {score ? (
                                <>
                                    <div className="mt-2 flex items-baseline gap-2">
                                        <span className="text-ds-number text-fg leading-none tabular-nums">{score.score}</span>
                                        <span className="font-mono text-ds-caption text-fg-muted">/ 100</span>
                                    </div>
                                    <div className="flex h-2 mt-3 border border-line" role="img"
                                        aria-label={`Reach ${score.parts.reach}, Polish ${score.parts.polish}, Feel ${score.parts.feel}`}>
                                        <span className="bg-fg" style={{ width: `${score.parts.reach}%` }} />
                                        <span className="bg-fg-secondary" style={{ width: `${score.parts.polish}%` }} />
                                        <span className="bg-fg-muted" style={{ width: `${score.parts.feel}%` }} />
                                    </div>
                                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 font-mono text-ds-caption text-fg-muted">
                                        <span><i className="inline-block w-2 h-2 mr-1.5 bg-fg" />Reach {score.parts.reach}</span>
                                        <span><i className="inline-block w-2 h-2 mr-1.5 bg-fg-secondary" />Polish {score.parts.polish}</span>
                                        {score.feel !== null
                                            ? <span><i className="inline-block w-2 h-2 mr-1.5 bg-fg-muted" />Feel {score.parts.feel}</span>
                                            : <span>Feel not scored yet</span>}
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="mt-2 text-ds-heading text-fg-muted leading-none">Untested</div>
                                    <div className="mt-3 font-mono text-ds-caption text-fg-muted">No emulation results yet</div>
                                </>
                            )}
                        </div>

                        {/* Actions. Comparing is what the site is for, so it leads. */}
                        <div className="px-4 py-4 sm:col-span-2 lg:col-span-1 flex flex-col justify-center gap-2">
                            <Link
                                href={compareUrl}
                                className="flex items-center justify-center px-4 py-3 bg-fg hover:bg-fg-secondary text-surface-page font-mono text-ds-label transition-colors"
                            >
                                Compare in VS Mode
                            </Link>
                            {buy && (
                                <a
                                    href={buy.url}
                                    target="_blank"
                                    rel="noopener noreferrer sponsored"
                                    className={`flex items-center justify-center px-4 py-3 font-mono text-ds-label transition-colors ${
                                        buy.confidence === 'direct'
                                            ? 'border border-fg-muted text-fg hover:bg-fg hover:text-surface-page'
                                            : 'border border-dashed border-line-strong text-fg-secondary hover:border-fg hover:text-fg'
                                    }`}
                                >
                                    {buy.confidence === 'direct' ? `Buy on ${buy.vendor}` : `Search ${buy.vendor}`}
                                </a>
                            )}
                            {discontinued && (
                                <div className="flex items-center justify-center px-4 py-3 border border-dashed border-line-strong text-fg-muted font-mono text-ds-label">
                                    Discontinued
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {buy && <AffiliateDisclosure className="mt-3" />}
                {discontinued && successor && (
                    <Link
                        href={`/consoles/${successor.slug}`}
                        className="group mt-3 flex items-center justify-between gap-3 border border-line px-4 py-3 text-left hover:border-fg-muted hover:bg-surface-raised transition-colors"
                    >
                        <span className="min-w-0">
                            <span className="block font-mono text-ds-caption text-fg-muted mb-1">Current model</span>
                            <span className="block font-mono text-ds-label text-fg truncate">{successor.name}</span>
                        </span>
                        <span className="font-mono text-ds-caption text-fg shrink-0">View &rarr;</span>
                    </Link>
                )}

                {/* Key specs */}
                {keyShown.length > 0 && (
                    <dl className={`mt-4 grid grid-cols-2 sm:grid-cols-3 ${keyShown.length >= 6 ? '' : keyShown.length === 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'} pl-px pt-px text-left`}>
                        {keyShown.map(([k, v, sub]) => (
                            <div key={k} className={`-ml-px -mt-px px-4 py-3 border border-line bg-surface-card min-w-0 ${keyShown.length % 2 === 1 && k === keyShown[keyShown.length - 1][0] ? 'col-span-2 sm:col-span-1' : ''}`}>
                                <dt className="font-mono text-ds-caption text-fg-muted">{k}</dt>
                                <dd className="mt-1 text-ds-body font-semibold text-fg truncate" title={v ?? undefined}>{v}</dd>
                                {sub && <dd className="font-mono text-ds-caption text-fg-muted truncate" title={sub}>{sub}</dd>}
                            </div>
                        ))}
                    </dl>
                )}
            </div>
        </div>
    );
};

export default ConsoleHero;
