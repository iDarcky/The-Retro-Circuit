import Link from '../ui/HoverPrefetchLink';
import type { ReactNode } from 'react';
import Bit from '../brand/Bit';
import { Band, Look, Section, type Tone } from '../look/Look';
import { h3 } from '../look/styles';

/** Where a lost visitor most likely wanted to go. Shared by the 404 and the error screens. */
const DESTINATIONS = [
    { href: '/consoles', name: 'Console vault', note: 'Every handheld, every spec' },
    { href: '/arena', name: 'VS mode', note: 'Put two handhelds head to head' },
    { href: '/finder', name: 'Bit finder', note: 'Answer a few questions, get a pick' },
    { href: '/news', name: 'News and guides', note: 'What is new and worth buying' },
];

/** The band keeps the colour of the section that broke. */
const TONES: Record<string, Tone> = { vault: 'cyan', fabricators: 'mint', best: 'yellow', vs: 'blue', news: 'peach' };

/** The 404 / error layout: the coloured top with what happened, two buttons and Bit, then a grid
 *  of places to go next. */
export default function ErrorScreen({ code, title, message, actions, footnote, page = 'home', showLinks = true, alert = false }: {
    code: string;
    title: string;
    message: ReactNode;
    /** Buttons for the band: `button.band` and `button.bandLine`. */
    actions: ReactNode;
    footnote?: ReactNode;
    page?: string;
    showLinks?: boolean;
    alert?: boolean;
}) {
    return (
        <Look page={page} tone={TONES[page] ?? 'violet'} className="pb-10 lg:pb-16">
            <div role={alert ? 'alert' : undefined}>
                <Band
                    crumbs={[{ label: code }]}
                    title={title}
                    lead={message}
                    artCentered
                    art={(
                        <>
                            <span className="block lg:hidden"><Bit size={150} /></span>
                            <span className="hidden lg:block"><Bit size={270} /></span>
                        </>
                    )}
                >
                    <div className="mt-6 lg:mt-7 flex flex-col sm:flex-row flex-wrap gap-3">{actions}</div>
                    {footnote && <p className="mt-5 text-[16px] text-band-soft">{footnote}</p>}
                </Band>
            </div>

            {showLinks && (
                <Section id="places" title="Try one of these">
                    <ul className="grid sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-line">
                        {DESTINATIONS.map((d) => (
                            <li key={d.href}>
                                <Link href={d.href} className="group block h-full p-5 lg:p-6 border-r border-b border-line transition-colors hover:bg-surface-card">
                                    <span className={`${h3} text-link group-hover:underline underline-offset-4 decoration-2`}>{d.name}</span>
                                    <span className="block mt-1 leading-[1.45] text-fg-secondary">{d.note}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </Section>
            )}
        </Look>
    );
}
