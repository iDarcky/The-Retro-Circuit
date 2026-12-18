import type { Metadata } from 'next';
import Link from '../../../components/ui/HoverPrefetchLink';
import { notFound } from 'next/navigation';
import { AWARDS_2026 as E, HALL_OF_FAME } from '../../../lib/awards/editions';
import { SHOW_DRAFTS } from '../../../lib/articles';
import { Slide, OwnerNote } from '../../../components/awards/Slide';
import { Trophy } from '../../../components/awards/Trophy';
import { AwardsRail } from '../../../components/awards/AwardsRail';
import { AwardsLogo } from '../../../components/awards/AwardsLogo';
import { buttonClass } from '../../../components/ds';

// Static. Until the edition is switched on (`live`), only preview links and local builds show it.
export const revalidate = false;

export const metadata: Metadata = {
    title: { absolute: `${E.title} ${E.year}` },
    description: `${E.tagline} The best handhelds of ${E.year}, picked by The Retro Circuit.`,
    alternates: { canonical: `/awards/${E.year}` },
    robots: E.live ? undefined : { index: false, follow: false },
};

const SLIDES = [
    { id: 'opening', label: 'Opening', minor: true },
    { id: 'foreword', label: 'Foreword', minor: true },
    { id: 'the-year', label: `${E.year} in handhelds`, minor: true },
    { id: 'awards', label: 'The awards' },
    { id: 'how-we-judged', label: 'How we judged', minor: true },
    { id: 'hall-of-fame', label: 'Hall of fame', minor: true },
];

const plateBase = ['The Retro Circuit', <>Awards <b className="text-fg font-medium">{E.year}</b></>];

export default function Awards2026Page() {
    if (!E.live && !SHOW_DRAFTS) notFound();

    return (
        <div data-page="best" data-awards className="w-full bg-surface-page text-fg font-sans">
            <AwardsLogo />
            <AwardsRail slides={SLIDES} />

            <Slide id="opening" label="Opening" plate={[...plateBase, 'Edition 1']} foot="Opening" footRight={`theretrocircuit.com/awards/${E.year}`}>
                <div className="md:col-span-8 md:row-start-1">
                    <h1 className="awards-rise m-0 font-sans font-black tracking-[-0.05em] leading-[0.88] text-[clamp(44px,7.6vw,120px)]">
                        The Retro Circuit
                        <br />
                        <span className="text-page">Golden D-Pad</span>
                        <br />
                        Awards {E.year}
                    </h1>
                </div>
                <div className="hidden md:block md:col-start-9 md:col-span-4 md:row-start-1 self-center justify-self-end w-full max-w-[320px]">
                    <Trophy finish="gold" className="awards-rise w-full h-auto" title="The Golden D-Pad trophy" />
                </div>
                <p className="awards-rise md:col-span-7 m-0 mt-6 md:mt-8 text-[clamp(20px,2.4vw,28px)] leading-snug font-semibold max-w-[28ch]">
                    {E.tagline}
                </p>
                <div className="awards-rise md:col-start-9 md:col-span-4 self-end mt-6 md:mt-8 text-fg-secondary">
                    <p className="m-0">Handhelds shipped from 1 December 2025 to 15 December 2026.</p>
                    <a href="#foreword" className="inline-block mt-5 font-mono text-ds-label text-page underline underline-offset-4">
                        Scroll to begin ↓
                    </a>
                </div>
            </Slide>

            <Slide id="foreword" label="Foreword" plate={[...plateBase, 'Foreword']} footRight="Why we do this" foot="Foreword">
                <div className="md:col-span-7">
                    {E.foreword.length ? (
                        E.foreword.map((p, i) => (
                            <p key={i} className="awards-rise m-0 mb-5 text-[clamp(22px,3vw,38px)] leading-tight font-bold tracking-[-0.02em]">
                                {p}
                            </p>
                        ))
                    ) : (
                        <OwnerNote>Your foreword goes here: 2 or 3 sentences in your own voice. Why you started the site, and what {E.year} meant for handhelds.</OwnerNote>
                    )}
                </div>
                <div className="md:col-start-9 md:col-span-4 self-end grid gap-4 mt-6 md:mt-0">
                    <div className="border-t border-line-strong pt-3">
                        <p className="m-0 mb-1 font-pixel text-[12px] leading-relaxed text-page">No sponsors</p>
                        <p className="m-0 text-ds-body text-fg-secondary">No brand paid, sent a device for an award or knew before this page went up.</p>
                    </div>
                    <div className="border-t border-line-strong pt-3">
                        <p className="m-0 mb-1 font-pixel text-[12px] leading-relaxed text-page">Honest sources</p>
                        <p className="m-0 text-ds-body text-fg-secondary">Data builds the shortlist and a person makes the call. We say which is which.</p>
                    </div>
                </div>
            </Slide>

            <Slide id="the-year" label={`${E.year} in handhelds`} plate={[...plateBase, 'The year']} foot="The year" footRight={`${E.year} in handhelds`}>
                <h2 className="md:col-span-12 m-0 mb-6 font-pixel text-[clamp(15px,2vw,22px)] leading-relaxed">{E.yearHeadline}</h2>
                <dl className="md:col-span-12 m-0 grid grid-cols-2 md:grid-cols-5 border-t border-l border-line-strong">
                    {E.stats.map((s) => (
                        <div key={s.label} className="border-r border-b border-line-strong p-3.5 md:p-5">
                            <dt className="sr-only">{s.label}</dt>
                            <dd className="m-0">
                                <span className="block font-black tracking-[-0.04em] leading-none text-[clamp(34px,4.4vw,64px)]">{s.value}</span>
                                <span className="block mt-2 text-ds-body text-fg-secondary">{s.label}</span>
                            </dd>
                        </div>
                    ))}
                </dl>
            </Slide>

            <Slide id="awards" label="The awards" plate={[...plateBase, 'The awards']} footRight="Coming next" foot="The awards">
                <div className="md:col-span-12 grid place-items-center text-center gap-5 py-10">
                    <Trophy finish="gold" className="w-20 h-auto" />
                    <h2 className="m-0 font-pixel text-[clamp(15px,2vw,22px)] leading-relaxed">The awards</h2>
                    <OwnerNote>The Golden D-Pad and the award chapters are added in the next step.</OwnerNote>
                </div>
            </Slide>

            <Slide id="how-we-judged" label="How we judged" plate={[...plateBase, 'Method']} footRight="How we judged" foot="How we judged">
                <h2 className="md:col-span-12 m-0 mb-6 font-pixel text-[clamp(15px,2vw,22px)] leading-relaxed">How we judged</h2>
                <div className="md:col-span-12 grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] border-t border-l border-line-strong">
                    {E.method.map((m) => (
                        <div key={m.title} className="border-r border-b border-line-strong p-5">
                            <h3 className="m-0 mb-2.5 font-pixel text-[12px] leading-relaxed text-page">{m.title}</h3>
                            <p className="m-0 text-ds-body text-fg-secondary">{m.body}</p>
                        </div>
                    ))}
                </div>
            </Slide>

            <Slide id="hall-of-fame" label="Hall of fame" plate={[...plateBase, 'Hall of fame']} foot={`${E.title} ${E.year}`} footRight={`Next edition: December ${E.year + 1}`}>
                <p className="md:col-span-8 m-0 text-[clamp(26px,3.6vw,46px)] leading-[1.15] font-bold tracking-[-0.02em]">{E.closing}</p>
                <div className="md:col-span-12 mt-8 grid grid-cols-[repeat(auto-fit,minmax(min(100%,180px),1fr))] border-t border-l border-line-strong">
                    {[...HALL_OF_FAME, ...[1, 2, 3].map((n) => ({ year: E.year + n, winnerName: undefined, winnerSlug: undefined }))].map((h) => (
                        <div key={h.year} className="border-r border-b border-line-strong p-4 min-h-[120px]">
                            <span className={`font-pixel text-[16px] ${h.year === E.year ? 'text-page' : 'text-line-strong'}`}>{h.year}</span>
                            <p className="m-0 mt-2.5 text-ds-body text-fg-secondary">
                                {h.winnerSlug ? <Link href={`/consoles/${h.winnerSlug}`}>{h.winnerName}</Link> : h.year === E.year ? 'Revealed soon' : 'To be decided'}
                            </p>
                        </div>
                    ))}
                </div>
                <div className="md:col-span-12 mt-8 flex flex-wrap gap-3">
                    <a href="#opening" className={buttonClass('outline')}>Back to the top</a>
                    <Link href="/consoles" className={buttonClass('outline')}>All handhelds</Link>
                    <Link href="/arena" className={buttonClass('outline')}>Compare in VS</Link>
                    <Link href="/finder" className={buttonClass('outline')}>Find your handheld</Link>
                </div>
            </Slide>
        </div>
    );
}
