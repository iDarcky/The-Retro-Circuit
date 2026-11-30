import type { ReactNode } from 'react';
import { ArrowUpRight, Linkedin } from 'lucide-react';
import { siteConfig } from '../../config/site';
import { PageHeader, SectionTitle, buttonClass } from '../../components/ds';
import EmailActionCard from '../../components/about/EmailActionCard';
import { fetchConsoleAndVariantCounts } from '../../app/actions/consoles';
import { fetchPublicManufacturers } from '../../app/actions/manufacturers';

export const metadata = {
    title: 'About | The Retro Circuit',
    description: "The story behind The Retro Circuit. Why it was built, what it stands for, and where it's going.",
    alternates: { canonical: '/about' },
};

const STACK: Array<[string, string]> = [
    ['Framework', 'Next.js 16, App Router'],
    ['Interface', 'React 19, Tailwind CSS'],
    ['Data', 'Supabase (PostgreSQL)'],
    ['Language', 'TypeScript, strict'],
    ['Hosting', 'Vercel'],
];

export default async function AboutPage() {
    const [counts, brands] = await Promise.all([fetchConsoleAndVariantCounts(), fetchPublicManufacturers()]);

    const stats: Array<[string, string]> = [
        [String(counts.consoles), 'handhelds'],
        [String(counts.variants), 'configurations'],
        [String(brands.length), 'brands'],
        [siteConfig.est, 'started'],
    ];

    return (
        <main data-page="about" className="bg-surface-page min-h-screen text-fg font-sans pb-24">
            <div className="max-w-[1064px] mx-auto px-4 md:px-8">
                <PageHeader
                    lead="About the"
                    accent="Circuit"
                    subtitle="A retro handheld database built by one person who loves the hardware, the data and good design."
                />

                {/* Numbers: one shared-border strip, 2 across on phones, 4 on desktop */}
                <div className="grid grid-cols-2 md:grid-cols-4 pl-px pt-px">
                    {stats.map(([value, label]) => (
                        <div key={label} className="-ml-px -mt-px border border-line bg-surface-card px-5 py-5">
                            <div className="text-ds-number text-fg">{value}</div>
                            <div className="mt-2 font-mono text-ds-label text-fg-muted">{label}</div>
                        </div>
                    ))}
                </div>

                <div className="mt-14 md:mt-16 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-14 lg:gap-16 items-start">
                    {/* Story column */}
                    <div className="min-w-0 flex flex-col gap-14">
                        <section aria-labelledby="why">
                            <SectionTitle id="why">Why it exists</SectionTitle>
                            <Prose>
                                <p>The retro handheld market is a maze of fragmented data. Variants, revisions and silent upgrades make it hard to know what you are actually buying.</p>
                                <p>The Circuit exists to cut through that. Not by cataloguing everything, but by cataloguing things correctly, with the kind of judgment that knows when two devices that share a name are the same product, and when they are not.</p>
                                <p>There are already good sites in this space and this is not an attempt to replace them. It is a different take: a hub where good data, good design and a real love for the hardware finally sit together.</p>
                            </Prose>
                            <blockquote className="mt-8 border-l-2 border-page pl-5 text-ds-body-lg text-fg-secondary">
                                In a sea of opinions, we bring the raw signal.{' '}
                                <span className="text-fg font-medium">No feelings. Just data.</span>
                            </blockquote>
                        </section>

                        <section aria-labelledby="build">
                            <SectionTitle id="build">State of the build</SectionTitle>
                            <Prose>
                                <p>The Circuit is live but unfinished. Pre-alpha means the data keeps growing, features keep changing, and now and then something breaks. That is the deal for now.</p>
                                <p>The Console Vault, VS mode and the Finder are live. News, guides and rankings are growing. The priority is still getting the data right before building more on top of it.</p>
                            </Prose>
                        </section>

                        <section aria-labelledby="maker">
                            <SectionTitle id="maker">Who builds it</SectionTitle>
                            <div className="border border-line bg-surface-card p-6 md:p-8">
                                <div className="flex items-center gap-4 mb-6">
                                    <div aria-hidden="true" className="w-14 h-14 shrink-0 border border-line bg-surface-raised flex items-center justify-center font-pixel text-ds-caption text-page">
                                        DM
                                    </div>
                                    <div>
                                        <div className="text-ds-heading text-fg">Daniel</div>
                                        <div className="font-mono text-ds-label text-fg-muted">Product manager, maker of the Circuit</div>
                                    </div>
                                </div>
                                <Prose>
                                    <p>I wanted to build something like this for almost five years. The idea was always there. The problem was that I could not code, so it stayed an idea.</p>
                                    <p>I am a product manager by trade. I know how to define a problem, design a system, and tell when the output is wrong. What I did not have was the ability to build. AI changed that.</p>
                                    <p>The Circuit is the result of finally closing the gap between the thing in my head and the thing on the screen. It is built out of a love for data, for design, and for consoles that goes back further than I would like to admit.</p>
                                    <p>It is not finished. It probably never fully will be. But it is real, it is live, and it is mine.</p>
                                </Prose>
                                <p className="mt-6 font-mono text-ds-label text-fg-secondary">Daniel (iDarcky)</p>
                            </div>
                        </section>
                    </div>

                    {/* Side column */}
                    <aside className="min-w-0 flex flex-col gap-14 lg:sticky lg:top-24">
                        <section aria-labelledby="contact">
                            <SectionTitle id="contact">Get in touch</SectionTitle>
                            <div className="flex flex-col pt-px">
                                <div className="-mt-px"><EmailActionCard /></div>
                                <LinkRow
                                    href={siteConfig.links.linkedin}
                                    icon={<Linkedin size={18} />}
                                    label="Connect"
                                    sublabel="LinkedIn"
                                />
                            </div>
                        </section>

                        <section aria-labelledby="credits">
                            <SectionTitle id="credits">Credits</SectionTitle>
                            <p className="text-ds-body text-fg-secondary">
                                The Circuit was not built in a vacuum. The tools, open-source projects and people that made it possible are listed on the credits page.
                            </p>
                            <a href="/credits" className={`${buttonClass('outline')} mt-5`}>See the credits</a>
                        </section>

                        <section aria-labelledby="stack">
                            <SectionTitle id="stack">Built with</SectionTitle>
                            <dl className="border-t border-line">
                                {STACK.map(([k, v]) => (
                                    <div key={k} className="flex items-baseline justify-between gap-4 py-3 border-b border-line">
                                        <dt className="font-mono text-ds-label text-fg-muted">{k}</dt>
                                        <dd className="font-mono text-ds-label text-fg text-right">{v}</dd>
                                    </div>
                                ))}
                            </dl>
                        </section>
                    </aside>
                </div>
            </div>
        </main>
    );
}

function Prose({ children }: { children: ReactNode }) {
    return <div className="flex flex-col gap-5 text-ds-body-lg text-fg-secondary max-w-[65ch]">{children}</div>;
}

function LinkRow({ href, icon, label, sublabel }: { href: string; icon: ReactNode; label: string; sublabel: string }) {
    return (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="group -mt-px flex items-center justify-between gap-4 border border-line bg-surface-card p-4 transition-colors hover:bg-surface-raised"
        >
            <span className="flex items-center gap-4">
                <span className="w-10 h-10 border border-line bg-surface-raised flex items-center justify-center text-fg-secondary group-hover:text-fg">
                    {icon}
                </span>
                <span>
                    <span className="block text-ds-body text-fg">{label}</span>
                    <span className="block font-mono text-ds-caption text-fg-muted">{sublabel}</span>
                </span>
            </span>
            <ArrowUpRight size={16} className="text-fg-muted group-hover:text-fg" />
        </a>
    );
}
