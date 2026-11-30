import { ArrowUpRight } from 'lucide-react';
import { PageHeader, SectionTitle } from '../../components/ds';

export const metadata = {
    title: 'Credits | The Retro Circuit',
    description: 'Acknowledgments and credits for the open-source tools, data, and contributors powering The Retro Circuit.',
    robots: { index: false, follow: true },
    alternates: { canonical: '/credits' },
};

type Credit = { name: string; role: string; href: string };

const TOOLS: Credit[] = [
    { name: 'Next.js', role: 'The framework every page is built on', href: 'https://nextjs.org' },
    { name: 'React', role: 'The interface library underneath', href: 'https://react.dev' },
    { name: 'Supabase', role: 'Database, sign-in and storage', href: 'https://supabase.com' },
    { name: 'Tailwind CSS', role: 'Styling', href: 'https://tailwindcss.com' },
    { name: 'Vercel', role: 'Hosting and analytics', href: 'https://vercel.com' },
    { name: 'Lucide', role: 'Icons', href: 'https://lucide.dev' },
    { name: 'Upstash', role: 'Rate limiting', href: 'https://upstash.com' },
    { name: 'Resend', role: 'Newsletter email', href: 'https://resend.com' },
    { name: 'Zod', role: 'Data validation', href: 'https://zod.dev' },
    { name: 'react-markdown', role: 'Articles and legal pages', href: 'https://github.com/remarkjs/react-markdown' },
];

const TYPE: Credit[] = [
    { name: 'Press Start 2P', role: 'Titles. By CodeMan38, SIL Open Font License', href: 'https://fonts.google.com/specimen/Press+Start+2P' },
    { name: 'Geist and Geist Mono', role: 'Reading text and labels. By Vercel, SIL Open Font License', href: 'https://vercel.com/font' },
];

export default function CreditsPage() {
    return (
        <main data-page="credits" className="bg-surface-page min-h-screen text-fg font-sans pb-24">
            <div className="max-w-[1064px] mx-auto px-4 md:px-8">
                <PageHeader
                    lead=""
                    accent="Credits"
                    subtitle="The Circuit was not built in a vacuum. These are the tools and people that made it possible."
                />

                <div className="border-t border-line pt-10 flex flex-col gap-14">
                    <section aria-labelledby="mission" className="max-w-[65ch]">
                        <SectionTitle id="mission">Mission</SectionTitle>
                        <p className="text-ds-body-lg text-fg-secondary">
                            This project is a tribute to the history of handheld gaming. It exists to preserve technical specifications and give enthusiasts a clean, data-driven way to explore them.
                        </p>
                        <blockquote className="mt-6 border-l-2 border-page pl-5 text-ds-body text-fg-secondary">
                            Inspired by the raw utility of old terminals and the precision of Swiss design.
                        </blockquote>
                    </section>

                    <CreditGrid id="tools" title="Built with" items={TOOLS} />
                    <CreditGrid id="type" title="Type" items={TYPE} />

                    <section aria-labelledby="you" className="max-w-[65ch]">
                        <SectionTitle id="you">Data and corrections</SectionTitle>
                        <p className="text-ds-body text-fg-secondary">
                            Spotted a wrong spec or sent us data we used? Email{' '}
                            <a href="mailto:contact@theretrocircuit.com" className="text-fg underline decoration-fg-muted underline-offset-4 hover:decoration-fg">
                                contact@theretrocircuit.com
                            </a>{' '}
                            and we will credit you here.
                        </p>
                    </section>
                </div>
            </div>
        </main>
    );
}

function CreditGrid({ id, title, items }: { id: string; title: string; items: Credit[] }) {
    return (
        <section aria-labelledby={id}>
            <SectionTitle id={id}>{title}</SectionTitle>
            <ul className="m-0 p-0 list-none grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 pl-px pt-px">
                {items.map((c) => (
                    <li key={c.name} className="-ml-px -mt-px">
                        <a
                            href={c.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex h-full items-start justify-between gap-4 border border-line bg-surface-card p-5 transition-colors hover:bg-surface-raised"
                        >
                            <span>
                                <span className="block text-ds-body text-fg">{c.name}</span>
                                <span className="mt-1 block font-mono text-ds-caption text-fg-muted">{c.role}</span>
                            </span>
                            <ArrowUpRight size={16} className="shrink-0 text-fg-muted group-hover:text-fg" />
                        </a>
                    </li>
                ))}
            </ul>
        </section>
    );
}
