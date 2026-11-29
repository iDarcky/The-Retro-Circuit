'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Share2, ExternalLink } from 'lucide-react';
import type { Manufacturer } from '../../lib/types';
import DeviceCard, { type CardDevice } from '../browse-v2/DeviceCard';
import BrandCard, { type BrandCardProps } from './BrandCard';
import AdminEditTrigger from '../admin/AdminEditTrigger';
import { ClampText, Dropdown, Tag } from '../ds';

/* A brand page, rebuilt to match the console page (2026-11-29). Same order and parts:
 *   breadcrumb + share · eyebrow, name, one line · logo beside the info box
 *   · key facts strip · About · the handhelds · similar brands
 * Everything is worked out on the server and passed in; this file only lays it out. */

export interface BrandStats {
    count: number;
    priceLo: number | null;
    priceHi: number | null;
    priceMedian: number | null;
    firstYear: number | null;
    lastYear: number | null;
    shapes: [string, number][];
    systems: [string, number][];
    chips: [string, number][];
}

interface Props {
    profile: Manufacturer;
    about: string | null;
    origin: string | null;
    devices: CardDevice[];
    stats: BrandStats;
    similar: BrandCardProps[];
    /** Two colour stops for the name, from the brand colour (lifted when too dark). */
    gradient: [string, string];
}

const H2 = ({ id, children, aside }: { id?: string; children: React.ReactNode; aside?: React.ReactNode }) => (
    <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
        <h2 id={id} className="font-pixel text-ds-title text-fg">{children}</h2>
        {aside && <div className="font-mono text-ds-caption text-fg-muted">{aside}</div>}
    </div>
);

const range = (a: number | null, b: number | null, fmt = (n: number) => String(n)) =>
    a === null || b === null ? null : a === b ? fmt(a) : `${fmt(a)} to ${fmt(b)}`;

export default function BrandPage({ profile, about, origin, devices, stats, similar, gradient }: Props) {
    const [copied, setCopied] = useState(false);
    const [sort, setSort] = useState('newest');
    const share = () => {
        navigator.clipboard?.writeText(window.location.href).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
        }).catch(() => {});
    };

    const newest = devices[0];
    const sorted = useMemo(() => {
        const list = [...devices];
        const y = (d: CardDevice) => Number(d.year) || 0;
        const p = (d: CardDevice, hi: boolean) => d.price ?? (hi ? -1 : Infinity);
        if (sort === 'oldest') list.sort((a, b) => y(a) - y(b));
        else if (sort === 'price-asc') list.sort((a, b) => p(a, false) - p(b, false));
        else if (sort === 'price-desc') list.sort((a, b) => p(b, true) - p(a, true));
        return list; // 'newest' is the server order
    }, [devices, sort]);
    const tags = [
        origin,
        profile.founded_year ? `Since ${profile.founded_year}` : null,
        `${stats.count} handheld${stats.count === 1 ? '' : 's'}`,
        stats.systems[0]?.[0] ? `Mostly ${stats.systems[0][0]}` : null,
    ].filter((t): t is string => !!t);

    const top = (t: [string, number][]) => t[0]?.[0] ?? null;
    const rest = (t: [string, number][]) => t.length > 1 ? t.map(([k, n]) => `${k} ${n}`).join(' · ') : null;
    const keyFacts = ([
        ['Releases', range(stats.firstYear, stats.lastYear), stats.lastYear ? `Latest in ${stats.lastYear}` : null, 'border-t-violet-500'],
        ['Main shape', top(stats.shapes), rest(stats.shapes), 'border-t-cyan-400'],
        ['Main system', top(stats.systems), rest(stats.systems), 'border-t-blue-400'],
        ['Most used chip', top(stats.chips), stats.chips.length > 1 ? `${stats.chips.length} chips in all` : null, 'border-t-emerald-400'],
        ['Typical price', stats.priceMedian ? `$${stats.priceMedian}` : null, range(stats.priceLo, stats.priceHi, (n) => `$${n}`), 'border-t-pink-400'],
    ] as [string, string | null, string | null, string][]).filter(([, v]) => v);

    return (
        <main data-page="fabricators" className="w-full bg-surface-page text-fg pb-24">
            <div className="max-w-[1064px] mx-auto px-4 md:px-8">
                {/* 1. Breadcrumb + share */}
                <div className="pt-6 mb-6 md:mb-8 flex items-center justify-between gap-4">
                    <nav aria-label="Breadcrumb" className="min-w-0">
                        <ol className="flex items-center gap-1.5 font-mono text-ds-caption">
                            <li><Link href="/fabricators" className="text-fg-muted hover:text-fg transition-colors">Fabricators</Link></li>
                            <li aria-hidden className="text-fg-muted">&rsaquo;</li>
                            <li aria-current="page" className="text-fg truncate">{profile.name}</li>
                        </ol>
                    </nav>
                    <div className="flex items-center gap-4 shrink-0">
                        <AdminEditTrigger id={profile.id} type="fabricator" displayMode="inline" />
                        <button type="button" onClick={share} className="inline-flex items-center gap-1.5 font-mono text-ds-caption text-fg-muted hover:text-fg transition-colors">
                            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />{copied ? 'Link copied' : 'Share'}
                        </button>
                    </div>
                </div>

                {/* 2. Name */}
                <div className="mb-6 md:mb-8 text-center">
                    <div className="font-mono text-ds-label text-fg-secondary">Fabricator</div>
                    <h1 className="mt-3 font-pixel text-ds-display-sm md:text-ds-display leading-tight break-words">
                        <span className="bg-clip-text text-transparent" style={{ backgroundImage: `linear-gradient(90deg, ${gradient[0]}, ${gradient[1]})` }}>{profile.name}</span>
                        <span aria-hidden="true" className="ds-cursor" style={{ color: gradient[1] }}>_</span>
                    </h1>
                    {tags.length > 0 && (
                        <ul className="mt-4 flex flex-wrap justify-center gap-2" aria-label="At a glance">
                            {tags.map((t) => <li key={t}><Tag>{t}</Tag></li>)}
                        </ul>
                    )}
                </div>

                {/* 3. Logo beside the info box (stacked on phones) */}
                <div className="lg:grid lg:grid-cols-2 lg:gap-8 lg:items-stretch">
                    <div className="mx-auto w-full max-w-[420px] lg:max-w-none lg:flex">
                        <div className="relative w-full aspect-[2/1] lg:aspect-auto lg:min-h-[280px] lg:h-full bg-surface-raised border border-line flex items-center justify-center p-8">
                            <span className="relative w-full max-w-[260px] h-24 bg-white px-5 py-4">
                                {profile.image_url ? (
                                    <span className="relative block w-full h-full"><Image src={profile.image_url} alt={`${profile.name} logo`} fill sizes="260px" className="object-contain" priority /></span>
                                ) : (
                                    <span className="absolute inset-0 flex items-center justify-center font-pixel text-ds-caption text-black text-center px-2">{profile.name}</span>
                                )}
                            </span>
                        </div>
                    </div>

                    <div className="mt-6 lg:mt-0 border border-line bg-surface-card">
                        <div className="grid grid-cols-2">
                            <div className="px-4 py-4 border-b border-r border-line">
                                <div className="font-mono text-ds-caption text-fg-muted">Handhelds</div>
                                <div className="mt-2 text-ds-number text-violet-400 leading-none tabular-nums">{stats.count}</div>
                                <div className="mt-3 font-mono text-ds-caption text-fg-muted">In the Vault</div>
                            </div>
                            <div className="px-4 py-4 border-b border-line">
                                <div className="font-mono text-ds-caption text-fg-muted">Price range</div>
                                <div className="mt-2 text-ds-number text-fg leading-none tabular-nums">{stats.priceLo !== null ? `$${stats.priceLo}` : 'Not known'}</div>
                                {stats.priceHi !== null && stats.priceHi !== stats.priceLo && (
                                    <div className="mt-3 font-mono text-ds-caption text-fg-muted">up to ${stats.priceHi}</div>
                                )}
                            </div>
                        </div>

                        {newest && (
                            <Link href={`/consoles/${newest.slug}`} className="group flex items-center gap-4 px-4 py-4 border-b border-line hover:bg-surface-raised transition-colors">
                                <span className="relative h-14 w-14 shrink-0 border border-line bg-surface-raised">
                                    {newest.image && <Image src={newest.image} alt="" fill sizes="56px" className="object-contain p-1" />}
                                </span>
                                <span className="min-w-0">
                                    <span className="block font-mono text-ds-caption text-fg-muted">Newest</span>
                                    <span className="block text-ds-label font-semibold text-fg truncate">{newest.name}</span>
                                    <span className="block font-mono text-ds-caption text-fg-muted">{[newest.year, newest.price ? `$${newest.price}` : null].filter(Boolean).join(' · ')}</span>
                                </span>
                                <span className="ml-auto font-mono text-ds-caption text-fg-muted group-hover:text-fg transition-colors">View &rarr;</span>
                            </Link>
                        )}

                        <div className="px-4 py-4 flex flex-col sm:flex-row gap-2 [&>*]:flex-1">
                            {newest && (
                                <Link href={`/arena/${newest.slug}-vs-select`} className="flex items-center justify-center px-4 py-3 bg-violet-600 hover:bg-violet-500 text-white font-mono text-ds-label transition-colors">
                                    Compare the {newest.name}
                                </Link>
                            )}
                            {profile.website ? (
                                <a href={profile.website} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 px-4 py-3 border border-fg-muted text-fg hover:bg-fg hover:text-surface-page font-mono text-ds-label transition-colors">
                                    Official site <ExternalLink size={14} strokeWidth={1.5} aria-hidden="true" />
                                </a>
                            ) : (
                                <span className="flex items-center justify-center px-4 py-3 border border-dashed border-line-strong text-fg-muted font-mono text-ds-label">No website on file</span>
                            )}
                        </div>
                    </div>
                </div>

                {/* 4. Key facts: same strip as the console page's key specs */}
                {keyFacts.length > 0 && (
                    <dl
                        className="mt-6 grid grid-cols-2 md:[grid-template-columns:repeat(var(--n),minmax(0,1fr))] pl-px pt-px"
                        style={{ ['--n' as string]: keyFacts.length } as React.CSSProperties}
                    >
                        {keyFacts.map(([k, v, sub, accent], idx) => (
                            <div key={k} className={`-ml-px -mt-px px-4 py-3 border border-line border-t-2 ${accent} bg-surface-card min-w-0 ${keyFacts.length % 2 === 1 && idx === keyFacts.length - 1 ? 'col-span-2 md:col-span-1' : ''}`}>
                                <dt className="font-mono text-ds-caption text-fg-muted">{k}</dt>
                                <dd className="mt-1 text-ds-body font-semibold text-fg truncate" title={v ?? undefined}>{v}</dd>
                                {sub && <dd className="font-mono text-ds-caption text-fg-muted truncate" title={sub}>{sub}</dd>}
                            </div>
                        ))}
                    </dl>
                )}

                {/* 5. About. Full text stays in the page; only its height is clipped. */}
                {(about || profile.known_for?.length || profile.who_its_for) && (
                    <section className="mt-14" aria-labelledby="about">
                        <H2 id="about">About</H2>
                        {about && <ClampText text={about} className="max-w-[72ch] text-ds-body text-fg-secondary leading-relaxed whitespace-pre-line" />}
                        {(profile.known_for?.length || profile.who_its_for) && (
                            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
                                {profile.known_for && profile.known_for.length > 0 && (
                                    <div className="border border-line bg-surface-card p-5">
                                        <h3 className="font-pixel text-ds-caption text-cyan-400 mb-3">Known for</h3>
                                        <ul className="flex flex-col gap-2">
                                            {profile.known_for.map((k) => (
                                                <li key={k} className="flex gap-2 text-ds-body text-fg-secondary"><span aria-hidden className="text-cyan-400">&rsaquo;</span>{k}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                                {profile.who_its_for && (
                                    <div className="border border-line bg-surface-card p-5">
                                        <h3 className="font-pixel text-ds-caption text-emerald-400 mb-3">Who it&apos;s for</h3>
                                        <p className="text-ds-body text-fg-secondary leading-relaxed">{profile.who_its_for}</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </section>
                )}

                {/* 6. Handhelds */}
                <section id="handhelds" className="mt-16 border-t border-line pt-10 scroll-mt-6" aria-labelledby="handhelds-title">
                    <H2 id="handhelds-title" aside={devices.length > 3 ? (
                        <Dropdown inline label="Sort" value={sort} onChange={setSort} className="min-w-[220px]" options={[
                            { value: 'newest', label: 'Newest first' },
                            { value: 'oldest', label: 'Oldest first' },
                            { value: 'price-asc', label: 'Price, low to high' },
                            { value: 'price-desc', label: 'Price, high to low' },
                        ]} />
                    ) : null}>Handhelds</H2>
                    {devices.length === 0 ? (
                        <div className="border border-line bg-surface-card px-6 py-10 text-center text-ds-body text-fg-secondary">No published handhelds from {profile.name} yet.</div>
                    ) : (
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                            {sorted.map((d, i) => <DeviceCard key={d.slug} d={d} priority={i < 4} />)}
                        </div>
                    )}
                </section>

                {/* 7. Similar brands */}
                {similar.length > 0 && (
                    <section className="mt-16 border-t border-line pt-10" aria-labelledby="similar">
                        <H2 id="similar">Similar brands</H2>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                            {similar.map((b) => <BrandCard key={b.href} {...b} />)}
                        </div>
                    </section>
                )}
            </div>
        </main>
    );
}
