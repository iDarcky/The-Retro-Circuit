import Link from '../ui/HoverPrefetchLink';
import type { ReactNode } from 'react';
import Bit from '../brand/Bit';

/** Where a lost visitor most likely wanted to go. Shared by the 404 and the error screens. */
const DESTINATIONS = [
    { href: '/consoles', name: 'Console vault', note: 'Every handheld, every spec' },
    { href: '/arena', name: 'VS mode', note: 'Put two handhelds head to head' },
    { href: '/finder', name: 'Bit finder', note: 'Answer a few questions, get a pick' },
    { href: '/news', name: 'News and guides', note: 'What is new and worth buying' },
];

/** The 404 / error layout in the design system: Bit, a small mono code line, a centred pixel
 *  title with the page gradient on the second word, a short line, two buttons and a grid of
 *  places to go next. Detail-page width (1064), centred like other detail pages. */
export default function ErrorScreen({ code, lead, accent, message, actions, footnote, page = 'home', showLinks = true, alert = false }: {
    code: string;
    lead: string;
    accent: string;
    message: ReactNode;
    actions: ReactNode;
    footnote?: ReactNode;
    page?: string;
    showLinks?: boolean;
    alert?: boolean;
}) {
    return (
        <div
            data-page={page}
            role={alert ? 'alert' : undefined}
            className="max-w-[1064px] mx-auto px-4 md:px-8 pt-10 md:pt-16 pb-16 md:pb-24"
        >
            <div className="flex flex-col items-center text-center">
                <Bit size={120} className="md:hidden" />
                <Bit size={160} className="hidden md:block" />
                <p className="mt-6 font-mono text-ds-label text-page">{code}</p>
                <h1 className="mt-3 font-pixel text-ds-display-sm md:text-ds-display text-fg text-balance">
                    {lead}{' '}
                    <span className="bg-gradient-to-r from-page to-page-2 bg-clip-text text-transparent">{accent}</span>
                    <span aria-hidden="true" className="ds-cursor text-page-2">_</span>
                </h1>
                <p className="mt-4 max-w-[52ch] text-ds-body-lg text-fg-secondary">{message}</p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">{actions}</div>
                {footnote && <p className="mt-6 font-mono text-ds-caption text-fg-muted">{footnote}</p>}
            </div>

            {showLinks && (
                <nav aria-label="Places to go" className="mt-14 md:mt-20">
                    <h2 className="font-pixel text-ds-title text-fg text-center">Try one of these</h2>
                    <ul className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 pl-px pt-px">
                        {DESTINATIONS.map((d) => (
                            <li key={d.href} className="-ml-px -mt-px">
                                <Link
                                    href={d.href}
                                    className="group flex h-full flex-col gap-1 border border-line bg-surface-card p-5 transition-colors duration-150 hover:bg-surface-raised hover:border-fg-muted focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fg"
                                >
                                    <span className="flex items-center justify-between text-ds-heading text-fg">
                                        {d.name}
                                        <span aria-hidden="true" className="font-mono text-fg-muted transition-transform duration-150 group-hover:text-page motion-safe:group-hover:translate-x-0.5">→</span>
                                    </span>
                                    <span className="text-ds-body text-fg-muted">{d.note}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>
            )}
        </div>
    );
}
