import type { ReactNode } from 'react';
import { ArrowUpRight, Linkedin } from 'lucide-react';
import { siteConfig } from '../../config/site';
import Bit from '../../components/brand/Bit';
import EmailActionCard from '../../components/about/EmailActionCard';
import { Band, Look } from '../../components/look/Look';
import { button, COLUMN, h2, h3 } from '../../components/look/styles';
import Link from '../../components/ui/HoverPrefetchLink';
import { fetchConsoleAndVariantCounts } from '../../app/actions/consoles';
import { fetchPublicManufacturers } from '../../app/actions/manufacturers';

export const metadata = {
    title: 'About | The Retro Circuit',
    description: "The story behind The Retro Circuit. Why it was built, what it stands for, and where it's going.",
    alternates: { canonical: '/about' },
};


export default async function AboutPage() {
    const [counts, brands] = await Promise.all([fetchConsoleAndVariantCounts(), fetchPublicManufacturers()]);

    const stats: Array<[string, string]> = [
        [String(counts.consoles), 'handhelds'],
        [String(counts.variants), 'versions'],
        [String(brands.length), 'brands'],
        [siteConfig.est, 'started'],
    ];

    return (
        <Look page="about" tone="peach" className="pb-10 lg:pb-16">
            <Band
                title="About the Circuit"
                lead="A retro handheld database built by one person who loves the hardware, the data and good design."
                artCentered
                art={(
                    <>
                        <span className="block lg:hidden"><Bit size={140} /></span>
                        <span className="hidden lg:block"><Bit size={270} /></span>
                    </>
                )}
            >
                <dl className="mt-6 lg:mt-8 grid grid-cols-2 sm:flex sm:flex-wrap gap-x-10 lg:gap-x-12 gap-y-4">
                    {stats.map(([value, label]) => (
                        <div key={label} className="flex flex-col-reverse justify-end">
                            <dt className="text-[17px] text-band-soft">{label}</dt>
                            <dd className="text-[32px] lg:text-[38px] leading-[1.1] font-extrabold">{value}</dd>
                        </div>
                    ))}
                </dl>
            </Band>

            <div className={`${COLUMN} pt-10 lg:pt-[60px] grid grid-cols-1 lg:grid-cols-[minmax(0,680px)_minmax(0,1fr)] gap-12 lg:gap-20 items-start`}>
                <div className="min-w-0 flex flex-col gap-12 lg:gap-14">
                    <Block id="why" title="Why it exists">
                        <p>The retro handheld market is a maze of fragmented data. Variants, revisions and silent upgrades make it hard to know what you are actually buying.</p>
                        <p>The Circuit exists to cut through that. Not by cataloguing everything, but by cataloguing things correctly, with the kind of judgment that knows when two devices that share a name are the same product, and when they are not.</p>
                        <p>There are already good sites in this space and this is not an attempt to replace them. It is a different take: a hub where good data, good design and a real love for the hardware finally sit together.</p>
                        <blockquote className="mt-2 px-5 lg:px-7 py-5 lg:py-6 bg-surface-card text-[21px] lg:text-[24px] leading-[1.4]">
                            In a sea of opinions, we bring the raw signal. <strong className="font-bold text-link">No feelings. Just data.</strong>
                        </blockquote>
                    </Block>

                    <Block id="build" title="State of the build">
                        <p>The Circuit is live but unfinished. Pre-alpha means the data keeps growing, features keep changing, and now and then something breaks. That is the deal for now.</p>
                        <p>The Console Vault, VS mode and the Finder are live. News, guides and rankings are growing. The priority is still getting the data right before building more on top of it.</p>
                    </Block>

                    <Block id="maker" title="Who builds it">
                        <div className="flex items-center gap-4 mb-1">
                            <span aria-hidden="true" className="w-16 h-16 shrink-0 bg-band text-band-ink flex items-center justify-center font-pixel text-[18px]">DM</span>
                            <div>
                                <p className={h3}>Daniel</p>
                                <p className="text-fg-secondary leading-[1.4]">Product manager, maker of the Circuit</p>
                            </div>
                        </div>
                        <p>I wanted to build something like this for almost five years. The idea was always there. The problem was that I could not code, so it stayed an idea.</p>
                        <p>I am a product manager by trade. I know how to define a problem, design a system, and tell when the output is wrong. What I did not have was the ability to build. AI changed that.</p>
                        <p>The Circuit is the result of finally closing the gap between the thing in my head and the thing on the screen. It is built out of a love for data, for design, and for consoles that goes back further than I would like to admit.</p>
                        <p>It is not finished. It probably never fully will be. But it is real, it is live, and it is mine.</p>
                        <p className="font-bold">Daniel (iDarcky)</p>
                    </Block>
                </div>

                <aside className="min-w-0 flex flex-col gap-12 lg:sticky lg:top-10">
                    <section aria-labelledby="contact">
                        <h2 id="contact" className={`${h2} mb-4`}>Get in touch</h2>
                        <div className="border-t border-line">
                            <EmailActionCard />
                            <a href={siteConfig.links.linkedin} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-4 min-h-[72px] py-3 border-b border-line">
                                <Linkedin size={26} aria-hidden="true" className="shrink-0 text-link" />
                                <span className="grow leading-[1.35]">
                                    <span className="block font-bold group-hover:underline underline-offset-4">LinkedIn</span>
                                    <span className="block text-[17px] text-fg-secondary">Connect</span>
                                </span>
                                <ArrowUpRight size={22} aria-hidden="true" className="shrink-0 text-fg-secondary group-hover:text-fg" />
                            </a>
                        </div>
                    </section>

                    <section aria-labelledby="thanks">
                        <h2 id="thanks" className={`${h2} mb-4`}>Thanks</h2>
                        <div className="flex flex-col gap-4">
                            <p>This space has people who have put real work into it. The goal was never to compete with that or copy it, but to add to it. To contribute something that did not exist in quite this way before.</p>
                            <p>If something here helped you or sparked something in you, that is the point and we are happy.</p>
                        </div>
                        <Link href="/credits" className={`${button.line} mt-6`}>See who we thank</Link>
                    </section>
                </aside>
            </div>
        </Look>
    );
}

function Block({ id, title, children }: { id: string; title: string; children: ReactNode }) {
    return (
        <section aria-labelledby={id}>
            <h2 id={id} className={`${h2} mb-4`}>{title}</h2>
            <div className="flex flex-col gap-5">{children}</div>
        </section>
    );
}
