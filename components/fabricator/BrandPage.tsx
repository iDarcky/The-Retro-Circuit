'use client';

import { useMemo, useState } from 'react';
import { Share2 } from 'lucide-react';
import type { Manufacturer } from '../../lib/types';
import { money } from '../../lib/utils/money';
import AdminEditTrigger from '../admin/AdminEditTrigger';
import DeviceCard, { type CardDevice } from '../browse-v2/DeviceCard';
import ClampText from '../look/ClampText';
import { Dropdown } from '../look/controls';
import { BandLine, Look, Section } from '../look/Look';
import SuggestFix from '../look/SuggestFix';
import Tile from '../look/Tile';
import { button, COLUMN, crumb, h1, h3, titleSize, whole } from '../look/styles';
import Link from '../ui/HoverPrefetchLink';
import BrandCard, { type BrandCardProps } from './BrandCard';
import BrandLogo from './BrandLogo';

/* A brand page, in the same order as the console page: coloured top (name, tagline, logo, two
 * figures) · newest handheld and links · key facts · About · the handhelds · similar brands.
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
    tagline: string | null;
    devices: CardDevice[];
    stats: BrandStats;
    similar: BrandCardProps[];
}

const range = (a: number | null, b: number | null, fmt = (n: number) => String(n)) =>
    a === null || b === null ? null : a === b ? fmt(a) : `${fmt(a)} to ${fmt(b)}`;

export default function BrandPage({ profile, about, tagline, devices, stats, similar }: Props) {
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

    const top = (t: [string, number][]) => t[0]?.[0] ?? null;
    /** "12 of 19", so a mix of shapes or systems does not read as the only one. */
    const share_ = (t: [string, number][]) => (t.length > 1 ? `${t[0][1]} of ${stats.count} handhelds` : null);
    const keyFacts = ([
        ['Releases', range(stats.firstYear, stats.lastYear), null],
        ['Main shape', top(stats.shapes), share_(stats.shapes)],
        ['Main system', top(stats.systems), share_(stats.systems)],
        ['Most used chip', top(stats.chips), stats.chips.length > 1 ? `${stats.chips.length} chips in all` : null],
        ['Typical price', stats.priceMedian ? money(stats.priceMedian) : null, null],
    ] as [string, string | null, string | null][]).filter(([, v]) => v);

    const prices = stats.priceLo === null ? null : stats.priceHi === stats.priceLo ? money(stats.priceLo) : `${money(stats.priceLo)} to ${money(stats.priceHi!)}`;

    const figure = `block ${(prices?.length ?? 0) > 13 ? 'text-[25px]' : 'text-[34px]'} lg:text-[44px] leading-none font-extrabold tracking-[-0.02em]`;

    return (
        <Look page="fabricators" tone="mint">
            <header className="cp-band bg-band text-band-ink">
                <div className={`${COLUMN} pt-2.5 lg:pt-5`}>
                    <BandLine
                        crumbs={[{ href: '/fabricators', label: 'Fabricators' }, { label: profile.name }]}
                        aside={(
                            <span className="flex items-center gap-5 shrink-0">
                                <AdminEditTrigger href={`/admin/fabricators?edit_id=${profile.id}`} className={crumb} />
                                <button type="button" onClick={share} className="inline-flex items-center gap-2 min-h-[44px] text-band-soft underline underline-offset-4 decoration-1 hover:text-band-ink hover:decoration-2">
                                    <Share2 size={18} aria-hidden="true" />{copied ? 'Link copied' : 'Share'}
                                </button>
                            </span>
                        )}
                    />
                    <div className="mt-1.5 lg:mt-4 lg:grid lg:grid-cols-[minmax(0,1fr)_38%] lg:gap-14 lg:items-center pb-7 lg:pb-12">
                        <div className="min-w-0">
                            <h1 className={`${h1} ${titleSize(profile.name)}`}>{profile.name}</h1>
                            {tagline && <p className="mt-3 lg:mt-5 max-w-[44ch] text-[19px] lg:text-[21px] leading-[1.5]">{tagline}</p>}
                        </div>
                        <div className="[&:not(:empty)]:my-6 lg:!my-0 mx-auto lg:row-span-2 flex items-center justify-center w-full max-w-[250px] [&:not(:empty)]:h-[110px] lg:max-w-[340px] lg:!h-[170px]">
                            <BrandLogo logo={profile.image_url ?? null} name={profile.name} sizes="340px" priority plain />
                        </div>
                        <dl className={`grid ${prices ? 'grid-cols-[auto_minmax(0,1fr)]' : ''} border-y border-band-line lg:border-0 lg:flex lg:gap-8 lg:self-start`}>
                            <div className="flex flex-col-reverse justify-end py-3.5 lg:py-0 pr-5 lg:pr-0">
                                <dt className="mt-1.5 text-[17px] leading-[1.3] text-band-soft">{stats.count === 1 ? 'handheld' : 'handhelds'}</dt>
                                <dd className={figure}>{stats.count}</dd>
                            </div>
                            {prices && (
                                <div className="flex flex-col-reverse justify-end py-3.5 lg:py-0 pl-5 lg:pl-8 border-l border-band-line">
                                    <dt className="mt-1.5 text-[17px] leading-[1.3] text-band-soft">launch prices</dt>
                                    <dd className={figure}>{prices}</dd>
                                </div>
                            )}
                        </dl>
                    </div>
                </div>
            </header>

            <div className={`${COLUMN} pt-8 lg:pt-11 grid gap-7 lg:gap-16 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-center`}>
                {newest && (
                    <Link href={`/consoles/${newest.slug}`} className="group flex items-center gap-[18px] lg:gap-7 text-fg">
                        <Tile src={newest.image} kind={newest.kind} sizes="200px" pad="p-3" className="shrink-0 w-[128px] h-[96px] lg:w-[200px] lg:h-[150px]" />
                        <span className="min-w-0 leading-[1.35]">
                            <span className="block text-fg-secondary">Newest handheld</span>
                            <span className="block text-[22px] lg:text-[26px] leading-[1.2] font-bold group-hover:underline underline-offset-4">{whole(newest.name)}</span>
                            <span className="block mt-1 text-fg-secondary">{[newest.year, newest.price ? money(newest.price) : null].filter(Boolean).join(', ')}</span>
                        </span>
                    </Link>
                )}
                <div className="flex flex-col gap-3">
                    {newest && <Link href="/finder" className={button.main}>Find my handheld</Link>}
                    {profile.website
                        ? <a href={profile.website} target="_blank" rel="noopener noreferrer" data-shop="no" data-placement="brand_website" className={button.line}>Official site<span aria-hidden="true">&#8599;</span></a>
                        : <p className="text-fg-secondary text-center">No website on file</p>}
                </div>
            </div>

            {keyFacts.length > 0 && (
                <Section id="facts" title="Key facts">
                    <dl className={`grid grid-cols-2 border-t border-l border-line ${keyFacts.length === 5 ? 'lg:grid-cols-5' : keyFacts.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
                        {keyFacts.map(([k, v, sub], i) => (
                            <div key={k} className={`min-w-0 px-4 lg:px-5 py-3.5 lg:py-[18px] border-r border-b border-line leading-[1.35] ${keyFacts.length % 2 === 1 && i === keyFacts.length - 1 ? 'col-span-2 lg:col-span-1' : ''}`}>
                                <dt className="text-[17px] text-fg-secondary">{k}</dt>
                                <dd className="mt-1 text-[20px] leading-[1.25] font-bold break-words">{v}</dd>
                                {sub && <dd className="mt-1 text-[17px] text-fg-secondary">{sub}</dd>}
                            </div>
                        ))}
                    </dl>
                </Section>
            )}

            {(about || profile.known_for?.length || profile.who_its_for) && (
                <Section id="about" title="About">
                    {/* The full text stays in the page; only its height is cut. */}
                    {about && <ClampText text={about} className="max-w-[68ch] text-[19px] leading-[1.55] whitespace-pre-line" />}
                    {(!!profile.known_for?.length || profile.who_its_for) && (
                        <div className={`${about ? 'mt-7' : ''} grid border-b border-line lg:border ${profile.known_for?.length && profile.who_its_for ? 'lg:grid-cols-2' : ''}`}>
                            {!!profile.known_for?.length && (
                                <div className="py-5 border-t border-line lg:border-t-0 lg:p-7">
                                    <h3 className={h3}>Known for</h3>
                                    <ul className="mt-3 flex flex-col gap-2.5">
                                        {profile.known_for.map((k) => (
                                            <li key={k} className="flex gap-3"><span aria-hidden="true" className="shrink-0 mt-[9px] w-2.5 h-2.5 bg-link" /><span>{k}</span></li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                            {profile.who_its_for && (
                                <div className={`py-5 border-t border-line lg:border-t-0 lg:p-7 ${profile.known_for?.length ? 'lg:border-l' : ''}`}>
                                    <h3 className={h3}>Who it’s for</h3>
                                    <p className="mt-3">{profile.who_its_for}</p>
                                </div>
                            )}
                        </div>
                    )}
                </Section>
            )}

            <Section
                id="handhelds"
                title="Handhelds"
                aside={devices.length > 3 ? (
                    <Dropdown inline label="Sort by" value={sort} onChange={setSort} className="w-full sm:w-auto [&>div]:sm:w-[230px]" options={[
                        { value: 'newest', label: 'Newest first' },
                        { value: 'oldest', label: 'Oldest first' },
                        { value: 'price-asc', label: 'Price, low to high' },
                        { value: 'price-desc', label: 'Price, high to low' },
                    ]} />
                ) : null}
            >
                {devices.length === 0
                    ? <p className="text-fg-secondary">No published handhelds from {profile.name} yet.</p>
                    : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 lg:gap-4">
                            {sorted.map((d, i) => <DeviceCard key={d.slug} d={d} priority={i < 4} showBrand={false} />)}
                        </div>
                    )}
            </Section>

            {similar.length > 0 && (
                <Section id="similar" title="Similar brands">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
                        {similar.map((b) => <BrandCard key={b.href} {...b} />)}
                    </div>
                </Section>
            )}

            <div className={`${COLUMN} pt-3.5 pb-12 lg:pt-2 lg:pb-16`}>
                <SuggestFix targetType="brand" targetId={profile.id} targetSlug={profile.slug} targetName={profile.name} />
            </div>
        </Look>
    );
}
