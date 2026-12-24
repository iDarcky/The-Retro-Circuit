import Link from '../../components/ui/HoverPrefetchLink';
import { ArrowUpRight } from 'lucide-react';
import Bit from '../../components/brand/Bit';
import { Band, Look, Note, Section } from '../../components/look/Look';
import Mascots from '../../components/look/Mascots';
import { COLUMN, h2, h3, inlineLink } from '../../components/look/styles';

export const metadata = {
    title: 'Credits | The Retro Circuit',
    description: 'The community sites, spreadsheet and creators The Retro Circuit builds on, plus the tools it runs on.',
    robots: { index: false, follow: true },
    alternates: { canonical: '/credits' },
};

const SOURCES = [
    {
        name: 'The Handhelds spreadsheet',
        by: 'by u/timeisart',
        what: 'The community spreadsheet that much of our early catalogue started from.',
        href: 'https://docs.google.com/spreadsheets/d/1irg60f9qsZOkhp0cwOU7Cy4rJQeyusEUzTNQzhoTYTU/edit',
    },
    { name: 'Retro Catalog', by: 'retrocatalog.com', what: 'A big catalogue of retro handhelds and their specs.', href: 'https://retrocatalog.com/' },
    { name: 'Retro Handhelds', by: 'retrohandhelds.gg', what: 'A community hub for retro handheld players.', href: 'https://retrohandhelds.gg/' },
];

const CHANNELS = [
    { name: 'Retro Game Corps', href: 'https://www.youtube.com/@RetroGameCorps' },
    { name: 'TechDweeb', href: 'https://www.youtube.com/@TechDweeb' },
    { name: 'Taki Udon', href: 'https://www.youtube.com/@TakiUdon' },
    { name: 'Isaac-OS', href: 'https://www.youtube.com/@Isaac-OS' },
];

const TOOLS = [
    { name: 'Next.js', what: 'The framework the site runs on', href: 'https://nextjs.org' },
    { name: 'React', what: 'The interface library', href: 'https://react.dev' },
    { name: 'Supabase', what: 'The database behind the catalogue', href: 'https://supabase.com' },
    { name: 'Tailwind CSS', what: 'Styling', href: 'https://tailwindcss.com' },
    { name: 'Vercel', what: 'Hosting', href: 'https://vercel.com' },
    { name: 'Lucide', what: 'Icons', href: 'https://lucide.dev' },
    { name: 'Press Start 2P', what: 'The pixel font, by CodeMan38', href: 'https://fonts.google.com/specimen/Press+Start+2P' },
    { name: 'Atkinson Hyperlegible Next', what: 'The reading font, by the Braille Institute', href: 'https://www.brailleinstitute.org/freefont/' },
    { name: 'Geist and Geist Mono', what: 'Menu and label fonts, by Vercel', href: 'https://vercel.com/font' },
];

const ext = { target: '_blank', rel: 'noopener noreferrer' } as const;

const grid = 'grid border-t border-l border-line';
const cell = 'group flex h-full border-r border-b border-line p-5 lg:p-6 transition-colors hover:bg-surface-card';
const Out = () => <ArrowUpRight size={22} aria-hidden="true" className="shrink-0 text-fg-secondary group-hover:text-link" />;

export default function CreditsPage() {
    return (
        <Look page="credits" tone="violet" className="pb-10 lg:pb-16">
            <Band
                title="Credits"
                lead="Thank you. This project is a tribute to the history of handheld gaming. It exists to preserve technical specifications and give enthusiasts a clean, data-driven place to explore them."
                art={<Mascots kinds={['emulation', 'legacy', 'pc_gaming', 'fpga']} />}
            />

            <Section id="sources" title="The people this builds on">
                <p className="mb-6 max-w-[62ch]">This community did the hard work long before us. If you love handhelds, go and support them.</p>
                <ul className={`${grid} md:grid-cols-3`}>
                    {SOURCES.map((s) => (
                        <li key={s.name}>
                            <a href={s.href} {...ext} className={`${cell} flex-col`}>
                                <span className="flex items-start justify-between gap-3">
                                    <span className={`${h3} group-hover:underline underline-offset-4 decoration-2`}>{s.name}</span>
                                    <Out />
                                </span>
                                <span className="text-[17px] text-link">{s.by}</span>
                                <span className="mt-2 leading-[1.45] text-fg-secondary">{s.what}</span>
                            </a>
                        </li>
                    ))}
                </ul>

                <h3 className={`${h3} mt-10 lg:mt-12`}>On YouTube</h3>
                <p className="mt-1 text-fg-secondary">The reviewers whose videos taught us what to look for.</p>
                <ul className={`${grid} mt-5 sm:grid-cols-2 lg:grid-cols-4`}>
                    {CHANNELS.map((c) => (
                        <li key={c.name}>
                            <a href={c.href} {...ext} className={`${cell} !py-4 items-center justify-between gap-3 font-bold`}>
                                <span className="group-hover:underline underline-offset-4 decoration-2">{c.name}</span>
                                <Out />
                            </a>
                        </li>
                    ))}
                </ul>

                <Note className="mt-8 max-w-[72ch]">
                    Device names, logos and trademarks belong to their makers. The Retro Circuit is independent and is not affiliated with or endorsed by any manufacturer or creator listed here.
                </Note>
            </Section>

            <Section id="tools" title="Built with">
                <ul className={`${grid} sm:grid-cols-2`}>
                    {TOOLS.map((t) => (
                        <li key={t.name}>
                            <a href={t.href} {...ext} className={`${cell} !py-4 items-start justify-between gap-4`}>
                                <span className="leading-[1.4]">
                                    <span className="block font-bold group-hover:underline underline-offset-4 decoration-2">{t.name}</span>
                                    <span className="block text-[17px] text-fg-secondary">{t.what}</span>
                                </span>
                                <Out />
                            </a>
                        </li>
                    ))}
                </ul>
            </Section>

            <section aria-labelledby="missing" className={`${COLUMN} pt-6 lg:pt-8`}>
                <div className="flex flex-col sm:flex-row items-center gap-6 lg:gap-10 bg-surface-card px-5 py-7 lg:px-10 lg:py-9">
                    <Bit size={130} />
                    <div>
                        <h2 id="missing" className={h2}>Missing someone?</h2>
                        <p className="mt-2 max-w-[60ch]">
                            If your work helped this site and you are not here,{' '}
                            <a href="mailto:hello@theretrocircuit.com" className={inlineLink}>tell us</a>{' '}
                            and we will credit you properly. Or read the{' '}
                            <Link href="/about" className={inlineLink}>story behind the site</Link>.
                        </p>
                    </div>
                </div>
            </section>
        </Look>
    );
}
