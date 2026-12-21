import type { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';
import Link from '../../components/ui/HoverPrefetchLink';
import { EDITIONS } from '../../lib/awards/badges';
import { isOpen, type AwardsEdition } from '../../lib/awards/editions';
import { openingText } from '../../lib/awards/opening';
import { Slide } from '../../components/awards/Slide';
import { Trophy } from '../../components/awards/Trophy';
import { AwardsTopBar } from '../../components/awards/AwardsTopBar';

/* Every edition of the Golden D-Pad Awards on one page (owner, 21 Dec 2026: "a standalone page"
 * at /awards). Static; refreshed when an edition opens (lib/awards/revalidate.ts), because then its
 * card names the handheld of the year. Until an edition opens, its card only says when. */

export const revalidate = false;

export const metadata: Metadata = {
    title: { absolute: "The Retro Circuit's Golden D-Pad Awards" },
    description: "The Retro Circuit's yearly awards for handhelds: the good, the bad and the... weird. Every edition and every handheld of the year.",
    alternates: { canonical: '/awards' },
};

const who = (w: { brand?: string; name: string }) => `${w.brand ? `${w.brand} ` : ''}${w.name}`;

function EditionCard({ e, first }: { e: AwardsEdition; first: boolean }) {
    const open = isOpen(e);
    const count = 1 + e.main.length + e.specials.length;
    return (
        <li className="-ml-px -mt-px">
            <Link
                href={`/awards/${e.year}`}
                className="group flex flex-col h-full bg-surface-card border border-line hover:bg-surface-raised p-5 md:p-7 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fg"
            >
                <span className="flex items-center justify-between gap-4">
                    <span className="font-pixel text-[16px] text-page">{e.year}</span>
                    {first && <span className="font-mono text-ds-caption text-fg-muted">First edition</span>}
                </span>
                <span className="mt-5 text-ds-heading font-bold">The Golden D-Pad Awards {e.year}</span>
                <span className="mt-1 text-ds-body text-fg-secondary">
                    {count} awards ·{' '}
                    {open ? <>Handheld of the year: <span className="text-fg">{e.goldenDPad.winners.map(who).join(' & ')}</span></> : `The winners are revealed on ${openingText(e.opensAt!)}.`}
                </span>
                <span className="mt-6 inline-flex items-center gap-1.5 font-mono text-ds-label text-fg group-hover:text-page">
                    {open ? 'See the winners' : 'See the countdown'}
                    <ArrowRight size={16} strokeWidth={2} aria-hidden className="motion-safe:group-hover:translate-x-0.5 motion-safe:transition-transform" />
                </span>
            </Link>
        </li>
    );
}

export default function AwardsIndexPage() {
    const editions = [...EDITIONS].filter((e) => e.live).sort((a, b) => b.year - a.year);
    const firstYear = Math.min(...EDITIONS.map((e) => e.year));
    const nextYear = (editions[0]?.year ?? new Date().getUTCFullYear()) + 1;

    return (
        <div data-page="best" data-awards className="w-full bg-surface-page text-fg font-sans">
            <AwardsTopBar sections={false} />
            <Slide id="awards" label="The Golden D-Pad Awards">
                <div className="md:col-span-8 self-center">
                    <h1 className="awards-rise m-0 font-sans font-black tracking-[-0.05em] leading-[0.88] text-[clamp(40px,12.5vw,72px)] md:text-[clamp(44px,5.4vw,92px)]">
                        The Retro Circuit&apos;s
                        <br />
                        <span className="text-page">Golden D&#8209;Pad</span>
                        <br />
                        Awards
                    </h1>
                    <p className="awards-rise m-0 mt-5 md:mt-7 max-w-[40ch] text-[clamp(20px,5.6vw,26px)] md:text-[clamp(20px,2.2vw,26px)] leading-snug font-semibold">
                        Every December, our picks for the year&apos;s handhelds: the good, the bad and the... weird.
                    </p>
                </div>
                <div className="hidden md:block md:col-start-10 md:col-span-3 self-center justify-self-end w-full max-w-[200px]">
                    <Trophy finish="gold" className="awards-rise w-full h-auto" title="The Golden D-Pad trophy" />
                </div>
                <ol className="md:col-span-12 m-0 mt-8 md:mt-10 p-0 list-none grid grid-cols-1 sm:grid-cols-2 pl-px pt-px">
                    {editions.map((e) => (
                        <EditionCard key={e.year} e={e} first={e.year === firstYear} />
                    ))}
                    <li className="-ml-px -mt-px flex flex-col bg-surface-page border border-line p-5 md:p-7">
                        <span className="font-pixel text-[16px] text-fg-muted">{nextYear}</span>
                        <span className="mt-5 text-ds-heading font-bold text-fg-muted">Next December</span>
                        <span className="mt-1 text-ds-body text-fg-muted">The next edition, with the handhelds of {nextYear}.</span>
                    </li>
                </ol>
            </Slide>
        </div>
    );
}
