import Link from 'next/link';
import Image from 'next/image';
import { ExternalLink } from 'lucide-react';
import type { ConsoleDetails, Manufacturer } from '../../lib/types';
import AdminEditTrigger from '../admin/AdminEditTrigger';
import DeviceCard, { type CardDevice } from '../browse-v2/DeviceCard';
import { PageHeader, SectionTitle, Box, buttonClass } from '../ds';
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

export default function BrandView({ profile, consoles }: { profile: Manufacturer; consoles: ConsoleDetails[] }) {
    const tagline = brandTagline(profile.description);
    const rest = tagline && profile.description ? profile.description.trim().slice(tagline.length).trim() : profile.description?.trim();
    const facts: [string, React.ReactNode][] = [
        ['Handhelds', consoles.length],
        ...(profile.country ? [['Origin', profile.country] as [string, React.ReactNode]] : []),
        ...(profile.founded_year ? [['Founded', profile.founded_year] as [string, React.ReactNode]] : []),
    ];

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
                    <dl className="grid grid-cols-2 sm:grid-cols-4 border border-line bg-surface-card">
                        {facts.map(([k, v]) => (
                            <div key={k} className="px-4 py-3 border-b sm:border-b-0 border-r border-line last:border-r-0">
                                <dt className="font-mono text-ds-caption text-fg-muted">{k}</dt>
                                <dd className="mt-1 text-ds-heading text-fg tabular-nums">{v}</dd>
                            </div>
                        ))}
                        <div className="px-4 py-3 flex items-center gap-2">
                            <span aria-hidden className="w-3 h-3 shrink-0" style={{ background: brandColor(profile.name, profile.brand_color) }} />
                            {profile.website ? (
                                <a href={profile.website} target="_blank" rel="noopener noreferrer" className={`${buttonClass('outline')} h-9 px-3`}>
                                    Official site <ExternalLink size={14} strokeWidth={1.5} />
                                </a>
                            ) : <span className="font-mono text-ds-caption text-fg-muted">No website on file</span>}
                        </div>
                    </dl>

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
                                {consoles.map((c, i) => <DeviceCard key={c.id} d={toDevice(c, profile.name)} priority={i < 4} />)}
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </main>
    );
}
