import Link from '../../components/ui/HoverPrefetchLink';
import { ArrowUpRight } from 'lucide-react';
import { PageHeader, SectionTitle } from '../../components/ds';
import Bit from '../../components/brand/Bit';

export const metadata = {
    title: 'Credits | The Retro Circuit',
    description: 'The community sites, spreadsheet and creators The Retro Circuit builds on, plus the tools it runs on.',
    robots: { index: false, follow: true },
    alternates: { canonical: '/credits' },
};

// The four small squares reuse the site's page colours, one per card.
const DOTS = ['bg-[#8b5cf6]', 'bg-[#22d3ee]', 'bg-[#f43f5e]', 'bg-[#fb923c]'];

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
    { name: 'Geist and Geist Mono', what: 'Reading and label fonts, by Vercel', href: 'https://vercel.com/font' },
];

const ext = { target: '_blank', rel: 'noopener noreferrer' } as const;

export default function CreditsPage() {
    return (
        <main data-page="credits" className="bg-surface-page min-h-screen text-fg font-sans pb-24">
            <div className="max-w-[1064px] mx-auto px-4 md:px-8">
                <PageHeader
                    lead=""
                    accent="Credits"
                    subtitle="Thank you. This project is a tribute to the history of handheld gaming. It exists to preserve technical specifications and give enthusiasts a clean, data-driven place to explore them."
                />

                <div className="border-t border-line pt-10 flex flex-col gap-16">
                    <section aria-labelledby="sources">
                        <SectionTitle id="sources">The people this builds on</SectionTitle>
                        <p className="-mt-3 mb-6 text-ds-body text-fg-secondary max-w-[60ch]">
                            This community did the hard work long before us. If you love handhelds, go and support them.
                        </p>
                        <ul className="m-0 p-0 list-none grid grid-cols-1 md:grid-cols-3 pl-px pt-px">
                            {SOURCES.map((s, i) => (
                                <li key={s.name} className="-ml-px -mt-px">
                                    <a href={s.href} {...ext} className="group flex h-full min-h-[190px] flex-col border border-line bg-surface-card p-6 transition-colors hover:bg-surface-raised">
                                        <span className="flex items-center gap-2 font-mono text-ds-caption text-fg-muted">
                                            <span aria-hidden="true" className={`w-2 h-2 ${DOTS[i % DOTS.length]}`} />
                                            {s.by}
                                        </span>
                                        <span className="mt-3 text-ds-heading text-fg">{s.name}</span>
                                        <span className="mt-2 text-ds-body text-fg-secondary">{s.what}</span>
                                        <span className="mt-auto pt-5 inline-flex items-center gap-1 font-mono text-ds-label text-fg-secondary group-hover:text-fg">
                                            Visit <ArrowUpRight size={14} />
                                        </span>
                                    </a>
                                </li>
                            ))}
                        </ul>

                        <h3 className="mt-12 text-ds-heading text-fg">On YouTube</h3>
                        <p className="mt-1 text-ds-body text-fg-secondary">The reviewers whose videos taught us what to look for.</p>
                        <ul className="mt-5 m-0 p-0 list-none flex flex-wrap gap-2">
                            {CHANNELS.map((c, i) => (
                                <li key={c.name}>
                                    <a href={c.href} {...ext} className="inline-flex h-10 items-center gap-2 border border-line px-4 font-mono text-ds-label text-fg-secondary transition-colors hover:border-fg hover:text-fg">
                                        <span aria-hidden="true" className={`w-2 h-2 ${DOTS[i % DOTS.length]}`} />
                                        {c.name}
                                        <ArrowUpRight size={14} className="text-fg-muted" />
                                    </a>
                                </li>
                            ))}
                        </ul>

                        <p className="mt-10 text-ds-label text-fg-muted max-w-[65ch]">
                            Device names, logos and trademarks belong to their makers. The Retro Circuit is independent and is not affiliated with or endorsed by any manufacturer or creator listed here.
                        </p>
                    </section>

                    <section aria-labelledby="tools">
                        <SectionTitle id="tools">Built with</SectionTitle>
                        <ul className="m-0 p-0 list-none grid grid-cols-1 sm:grid-cols-2 pl-px pt-px">
                            {TOOLS.map((t) => (
                                <li key={t.name} className="-ml-px -mt-px">
                                    <a href={t.href} {...ext} className="group flex h-full items-start justify-between gap-4 border border-line bg-surface-card p-5 transition-colors hover:bg-surface-raised">
                                        <span>
                                            <span className="block text-ds-body text-fg">{t.name}</span>
                                            <span className="mt-1 block font-mono text-ds-caption text-fg-muted">{t.what}</span>
                                        </span>
                                        <ArrowUpRight size={16} className="shrink-0 text-fg-muted group-hover:text-fg" />
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section aria-labelledby="missing" className="flex flex-col sm:flex-row items-center gap-6 border border-line bg-surface-card p-8 md:p-10">
                        <Bit size={110} />
                        <div>
                            <h2 id="missing" className="font-pixel text-ds-title text-fg">Missing someone?</h2>
                            <p className="mt-3 text-ds-body text-fg-secondary">
                                If your work helped this site and you are not here,{' '}
                                <a href="mailto:contact@theretrocircuit.com" className="text-fg underline decoration-fg-muted underline-offset-4 hover:decoration-fg">tell us</a>{' '}
                                and we will credit you properly. Or read the{' '}
                                <Link href="/about" className="text-fg underline decoration-fg-muted underline-offset-4 hover:decoration-fg">story behind the site</Link>.
                            </p>
                        </div>
                    </section>
                </div>
            </div>
        </main>
    );
}
