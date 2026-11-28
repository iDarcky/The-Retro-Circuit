import Link from 'next/link';
import Image from 'next/image';
import { ExternalLink } from 'lucide-react';
import type { ConsoleDetails, Manufacturer } from '../../lib/types';
import AdminEditTrigger from '../admin/AdminEditTrigger';
import DeviceCard, { type CardDevice } from '../browse-v2/DeviceCard';
import { PageHeader, SectionTitle, Box, Tag, buttonClass } from '../ds';
import { brandColor, brandTagline } from '../../lib/brand/theme';

/* One brand on the design system: the logo chip and the standard page header, a strip of
 * facts, the story, then every handheld as the same cards the Vault uses. Server-rendered;
 * a brand line-up is short enough that it needs no filters. */

function toDevice(c: ConsoleDetails, brand: string): CardDevice {
    const s: any = c.specs || {};
    const price = Number(s.price_launch_usd || s.price_avg_usd) || null;
    return {
        slug: c.slug,
        name: c.name,
        brand,
        image: c.image_url ?? null,
        shape: c.form_factor ?? null,
        price: price && price >= 20 ? Math.round(price) : null,
        year: s.release_date ? String(s.release_date).slice(0, 4) : null,
    };
}

const OS_LABEL: Record<string, string> = { android: 'Android', linux: 'Linux', windows: 'Windows', steamos: 'SteamOS', proprietary: 'Own OS' };
const cap = (v: string) => v.charAt(0).toUpperCase() + v.slice(1);

/** Count values and return them most common first: [["Android", 9], ["Linux", 4]]. */
function tally(values: (string | null | undefined)[]): [string, number][] {
    const n = new Map<string, number>();
    for (const v of values) if (v) n.set(v, (n.get(v) ?? 0) + 1);
    return [...n.entries()].sort((a, b) => b[1] - a[1]);
}

export default function BrandView({ profile, consoles }: { profile: Manufacturer; consoles: ConsoleDetails[] }) {
    const tagline = brandTagline(profile.description);
    const rest = tagline && profile.description ? profile.description.trim().slice(tagline.length).trim() : profile.description?.trim();
    const devices = consoles.map((c) => toDevice(c, profile.name));
    const prices = devices.map((d) => d.price).filter((p): p is number => !!p);
    const years = devices.map((d) => Number(d.year)).filter((y) => y > 1970);
    const lo = prices.length ? Math.min(...prices) : 0;
    const hi = prices.length ? Math.max(...prices) : 0;
    const first = years.length ? Math.min(...years) : 0;
    const last = years.length ? Math.max(...years) : 0;
    const origin = profile.country ? profile.country.split(',').pop()!.trim() : null;
    const facts: [string, React.ReactNode][] = [['Handhelds', consoles.length]];
    if (prices.length) facts.push(['Price range', lo === hi ? `$${lo}` : `$${lo} to $${hi}`]);
    if (years.length) facts.push(['Releases', first === last ? String(first) : `${first} to ${last}`]);
    if (origin) facts.push(['Based in', origin]);
    if (profile.founded_year) facts.push(['Founded', profile.founded_year]);

    const specs = (c: ConsoleDetails): any => c.specs || {};
    const mix: [string, [string, number][]][] = [
        ['Shapes', tally(consoles.map((c) => (c.form_factor ? cap(String(c.form_factor)) : null)))],
        ['Systems', tally(consoles.map((c) => { const o = specs(c).os_family; return o ? (OS_LABEL[o] ?? cap(o)) : null; }))],
        ['Chips', tally(consoles.map((c) => specs(c).soc_name)).slice(0, 4)],
    ];
    const mixShown = mix.filter(([, t]) => t.length > 0);
    const newest = devices[0];

    return (
        <main data-page="fabricators" className="bg-surface-page min-h-screen text-fg pb-24">
            <div className="px-5 md:px-12">
                <div className="max-w-[1400px] mx-auto">
                    <nav aria-label="Breadcrumb" className="pt-6">
                        <ol className="flex items-center gap-1.5 font-mono text-ds-caption">
                            <li><Link href="/fabricators" className="text-fg-muted hover:text-fg transition-colors">Fabricators</Link></li>
                            <li aria-hidden className="text-fg-muted">›</li>
                            <li aria-current="page" className="text-fg">{profile.name}</li>
                        </ol>
                    </nav>

                    <div className="flex flex-col md:flex-row md:items-end gap-6 md:gap-10">
                        <div className="flex-1 min-w-0">
                            <PageHeader
                                lead={profile.name}
                                accent="Handhelds"
                                subtitle={tagline ?? `Every ${profile.name} handheld in the Vault.`}
                            />
                        </div>
                        <div className="md:pb-8 flex items-center gap-3">
                            <span className="relative w-44 h-16 bg-white px-4 py-3 shrink-0">
                                {profile.image_url ? (
                                    <span className="relative block w-full h-full"><Image src={profile.image_url} alt={`${profile.name} logo`} fill sizes="176px" className="object-contain" priority /></span>
                                ) : (
                                    <span className="absolute inset-0 flex items-center justify-center font-pixel text-[10px] text-black uppercase">{profile.name}</span>
                                )}
                            </span>
                            <AdminEditTrigger id={profile.id} type="fabricator" displayMode="inline" />
                        </div>
                    </div>

                    {/* Facts strip */}
                    <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border border-line bg-surface-card">
                        {facts.map(([k, v]) => (
                            <div key={k} className="px-4 py-3 border-b lg:border-b-0 border-r border-line">
                                <dt className="font-mono text-ds-caption text-fg-muted">{k}</dt>
                                <dd className="mt-1 text-ds-body font-semibold text-fg tabular-nums">{v}</dd>
                            </div>
                        ))}
                        <div className="px-4 py-3 flex items-center gap-2 col-span-2 sm:col-span-1 lg:col-start-6">
                            <span aria-hidden className="w-3 h-3 shrink-0" style={{ background: brandColor(profile.name, profile.brand_color) }} />
                            {profile.website ? (
                                <a href={profile.website} target="_blank" rel="noopener noreferrer" className={`${buttonClass('outline')} h-9 px-3`}>
                                    Official site <ExternalLink size={14} strokeWidth={1.5} />
                                </a>
                            ) : <span className="font-mono text-ds-caption text-fg-muted">No website on file</span>}
                        </div>
                    </dl>

                    {/* Newest release, and what the line-up is made of */}
                    {(newest || mixShown.length > 0) && (
                        <section className="mt-6 grid grid-cols-1 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-4" aria-label="At a glance">
                            {newest && (
                                <Box className="flex flex-col sm:flex-row">
                                    <span className="relative sm:w-56 min-h-[168px] bg-surface-raised flex items-center justify-center p-4 shrink-0">
                                        {newest.image ? (
                                            <span className="relative block w-full h-[136px]"><Image src={newest.image} alt={newest.name} fill sizes="224px" className="object-contain" /></span>
                                        ) : <span className="font-mono text-ds-caption text-fg-muted">No photo yet</span>}
                                    </span>
                                    <div className="flex flex-col justify-between gap-4 p-5 border-t sm:border-t-0 sm:border-l border-line min-w-0">
                                        <div>
                                            <span className="font-mono text-ds-caption text-fg-muted">Newest from {profile.name}</span>
                                            <p className="mt-1 text-ds-heading text-fg truncate">{newest.name}</p>
                                            <p className="mt-1 font-mono text-ds-label text-fg-secondary">{[newest.year, newest.shape ? cap(String(newest.shape)) : null, newest.price ? `$${newest.price}` : null].filter(Boolean).join(' · ')}</p>
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            <Link href={`/consoles/${newest.slug}`} className={buttonClass('main')}>See specs</Link>
                                            <Link href={`/arena/${newest.slug}-vs-select`} className={buttonClass('outline')}>Compare</Link>
                                        </div>
                                    </div>
                                </Box>
                            )}
                            {mixShown.length > 0 && (
                                <Box className="p-5 flex flex-col gap-4">
                                    {mixShown.map(([title, rows]) => (
                                        <div key={title}>
                                            <span className="font-mono text-ds-caption text-fg-muted">{title}</span>
                                            <div className="mt-2 flex flex-wrap gap-2">
                                                {rows.map(([k, n]) => <Tag key={k}>{k}<span className="ml-1.5 text-fg-muted">{n}</span></Tag>)}
                                            </div>
                                        </div>
                                    ))}
                                </Box>
                            )}
                        </section>
                    )}

                    {/* Story */}
                    {(rest || profile.known_for?.length || profile.who_its_for) && (
                        <section className="mt-12 grid grid-cols-1 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-8 lg:gap-12">
                            {rest ? (
                                <div>
                                    <SectionTitle>About</SectionTitle>
                                    <p className="text-ds-body text-fg-secondary leading-relaxed max-w-[68ch] whitespace-pre-line">{rest}</p>
                                </div>
                            ) : <div />}
                            {(profile.known_for?.length || profile.who_its_for) && (
                                <div className="flex flex-col gap-4">
                                    {profile.known_for && profile.known_for.length > 0 && (
                                        <Box className="p-5">
                                            <h3 className="font-pixel text-ds-caption uppercase text-fg mb-3">Known for</h3>
                                            <ul className="flex flex-col gap-2">
                                                {profile.known_for.map((k) => (
                                                    <li key={k} className="flex gap-2 text-ds-body text-fg-secondary"><span aria-hidden className="text-fg-muted">›</span>{k}</li>
                                                ))}
                                            </ul>
                                        </Box>
                                    )}
                                    {profile.who_its_for && (
                                        <Box className="p-5">
                                            <h3 className="font-pixel text-ds-caption uppercase text-fg mb-3">Who it&apos;s for</h3>
                                            <p className="text-ds-body text-fg-secondary leading-relaxed">{profile.who_its_for}</p>
                                        </Box>
                                    )}
                                </div>
                            )}
                        </section>
                    )}

                    {/* Line-up */}
                    <section className="mt-16 border-t border-line pt-8" aria-label={`${profile.name} handhelds`}>
                        <SectionTitle aside={`${consoles.length} in the Vault`}>The line-up</SectionTitle>
                        {consoles.length === 0 ? (
                            <Box className="px-6 py-10 text-center text-ds-body text-fg-secondary">No published handhelds from {profile.name} yet.</Box>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3 md:gap-4">
                                {devices.map((d, i) => <DeviceCard key={d.slug} d={d} priority={i < 4} />)}
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </main>
    );
}
