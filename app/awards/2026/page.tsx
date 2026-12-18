import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from '../../../components/ui/HoverPrefetchLink';
import { notFound } from 'next/navigation';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { AWARDS_2026 as E, HALL_OF_FAME, type Award } from '../../../lib/awards/editions';
import { fetchHandheldFacts, type HandheldFacts } from '../../../lib/awards/facts';
import { SHOW_DRAFTS } from '../../../lib/articles';
import { Slide } from '../../../components/awards/Slide';
import { Trophy } from '../../../components/awards/Trophy';
import { AwardsDPad } from '../../../components/awards/AwardsDPad';
import { AwardsTopBar } from '../../../components/awards/AwardsTopBar';
import { StoryProgress } from '../../../components/awards/StoryProgress';
import { JumpLink } from '../../../components/awards/JumpLink';
import { BackgroundTryout } from '../../../components/awards/BackgroundTryout';
import { fetchYearStats } from '../../../lib/awards/year-stats';
import { AwardStory, GoldenStory } from '../../../components/awards/AwardStory';
import { buttonClass } from '../../../components/ds';

// Static. Until the edition is switched on (`live`), only preview links and local builds show it.
export const revalidate = false;

export const metadata: Metadata = {
    title: { absolute: `${E.title} ${E.year}` },
    description: `${E.tagline} The best handhelds of ${E.year}, picked by The Retro Circuit.`,
    alternates: { canonical: `/awards/${E.year}` },
    robots: E.live ? undefined : { index: false, follow: false },
};

const sectionTitle = 'm-0 font-pixel text-[clamp(16px,2.2vw,26px)] leading-[1.45]';

/** `**bold**` in the edition's text becomes a highlighted number. */
function rich(text: string): ReactNode[] {
    return text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i} className="text-page font-bold">{part}</strong> : part));
}

/** A chapter: a gold cover, then one full-screen story per award. */
function Chapter({ id, title, blurb, awards, facts }: { id: string; title: string; blurb: string; awards: Award[]; facts: Record<string, HandheldFacts> }) {
    return (
        <>
            <Slide id={id} label={title} className="awards-gold">
                <div className="md:col-span-7 self-center">
                    <p className="m-0 font-mono text-ds-label">{awards.length} awards</p>
                    <h2 className="m-0 mt-4 font-sans font-black tracking-[-0.055em] leading-[0.86] text-[clamp(56px,9vw,150px)]">{title}</h2>
                    <p className="m-0 mt-8 max-w-[34ch] text-[clamp(18px,2vw,24px)] font-semibold">{blurb}</p>
                </div>
                <ol className="md:col-start-9 md:col-span-4 self-center m-0 mt-8 md:mt-0 p-0 list-none border-t awards-rule">
                    {awards.map((a, i) => (
                        <li key={a.id}>
                            <JumpLink to={a.id} className="flex items-baseline gap-4 py-1.5 md:py-2.5 border-b awards-rule hover:bg-surface-page hover:text-page px-1">
                                <span className="font-mono text-ds-caption w-6 shrink-0">{String(i + 1).padStart(2, '0')}</span>
                                <span className="text-ds-body font-semibold">{a.name}</span>
                            </JumpLink>
                        </li>
                    ))}
                </ol>
            </Slide>
            {awards.map((a, i) => (
                <Slide key={a.id} id={a.id} label={a.name} fill story={{ chapter: title, index: i, total: awards.length }}>
                    <AwardStory id={a.id} award={a} index={i} total={awards.length} chapter={title} facts={facts} />
                </Slide>
            ))}
        </>
    );
}

export default async function Awards2026Page() {
    if (!E.live && !SHOW_DRAFTS) notFound();

    const everyAward = [E.goldenDPad, ...E.main, ...E.specials];
    const [facts, year] = await Promise.all([
        fetchHandheldFacts(everyAward.flatMap((a) => [...a.winners, ...a.nominees]).flatMap((x) => (x.slug ? [x.slug] : []))),
        fetchYearStats(E.eligibleFrom, E.eligibleTo, E.stats),
    ]);
    // `{count}` in the year text is the catalogued count (the fallback stats' first number offline).
    const count = String(year.count || E.stats[0]?.value || '');

    return (
        <div data-page="best" data-awards className="w-full bg-surface-page text-fg font-sans">
            <AwardsTopBar />
            <AwardsDPad />
            <StoryProgress />
            <BackgroundTryout />

            <Slide id="opening" label="Opening">
                <div className="md:hidden">
                    <Trophy finish="gold" className="awards-rise w-16 h-auto" title="The Golden D-Pad trophy" />
                </div>
                <div className="md:col-span-8 md:row-start-1">
                    <h1 className="awards-rise m-0 font-sans font-black tracking-[-0.05em] leading-[0.88] text-[clamp(46px,14.5vw,84px)] md:text-[clamp(44px,7.6vw,120px)]">
                        The Retro Circuit&apos;s
                        <br />
                        <span className="text-page">Golden D&#8209;Pad</span>
                        <br />
                        Awards {E.year}
                    </h1>
                    <p className="awards-rise m-0 mt-6 md:mt-8 text-[clamp(22px,6.4vw,28px)] md:text-[clamp(20px,2.4vw,28px)] leading-snug font-semibold">{E.tagline}</p>
                </div>
                <div className="hidden md:block md:col-start-9 md:col-span-4 md:row-start-1 self-center justify-self-end w-full max-w-[320px]">
                    <Trophy finish="gold" className="awards-rise w-full h-auto" title="The Golden D-Pad trophy" />
                </div>
                <JumpLink
                    to="welcome"
                    className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 font-mono text-ds-label text-page hover:text-fg"
                >
                    Scroll to begin
                    <ArrowDown aria-hidden className="w-4 h-4 motion-safe:animate-bounce" />
                </JumpLink>
            </Slide>

            {/* Welcome and disclaimer share one slide (owner, 18 Dec). */}
            <Slide id="welcome" label="Welcome">
                <div className="md:col-span-7">
                    <p className="awards-rise m-0 text-[clamp(26px,3.2vw,42px)] leading-[1.12] font-bold tracking-[-0.02em]">{E.intro[0]}</p>
                    {E.intro.slice(1).map((p, i) => (
                        <p key={i} className="m-0 mt-5 max-w-[62ch] text-ds-body-lg text-fg-secondary">{p}</p>
                    ))}
                </div>
                <aside aria-label="A quick disclaimer" className="md:col-start-8 md:col-span-5 self-center mt-4 md:mt-0 bg-surface-card border border-line p-5 md:p-7">
                    <h2 className="m-0 font-pixel text-[13px] leading-relaxed text-page">A quick disclaimer</h2>
                    {E.disclaimer.map((p, i) => (
                        <p key={i} className="m-0 mt-4 pt-4 border-t border-line first-of-type:border-t-0 first-of-type:pt-0 text-ds-body text-fg-secondary">{p}</p>
                    ))}
                </aside>
            </Slide>

            <Slide id="the-year" label="A year in handhelds">
                <div className="md:col-span-5">
                    <h2 className={`mb-6 md:mb-8 ${sectionTitle}`}>A year in handhelds</h2>
                    <p className="m-0 text-[clamp(22px,2.4vw,32px)] leading-[1.2] font-bold tracking-[-0.02em]">{rich(E.year_text[0].replace('{count}', count))}</p>
                    {E.year_text.slice(1).map((p, i) => (
                        <p key={i} className="m-0 mt-4 max-w-[60ch] text-ds-body text-fg-secondary">{rich(p.replace('{count}', count))}</p>
                    ))}
                </div>
                <dl className="md:col-start-7 md:col-span-6 self-center m-0 mt-8 md:mt-0 grid grid-cols-2 sm:grid-cols-3 pl-px pt-px">
                    {year.stats.map((s, i) => (
                        <div key={s.label} className={`-ml-px -mt-px bg-surface-card border border-line p-4 md:p-5 ${i === 0 ? 'col-span-2 sm:col-span-1' : ''}`}>
                            <dt className="sr-only">{s.label}</dt>
                            <dd className="m-0">
                                <span className={`block font-black tracking-[-0.04em] leading-none text-[clamp(28px,3vw,44px)] ${i === 0 ? 'text-page' : ''}`}>{s.value}</span>
                                <span className="block mt-2 text-ds-caption md:text-ds-body text-fg-secondary">{s.label}</span>
                            </dd>
                        </div>
                    ))}
                </dl>
            </Slide>

            <Chapter
                id="main-awards"
                title="The main awards"
                blurb="Slide through and each winner reveals itself."
                awards={E.main}
                facts={facts}
            />
            <Chapter id="circuit-specials" title="The Circuit specials" blurb="The less conventional ones." awards={E.specials} facts={facts} />

            <Slide id="golden-d-pad" label="The Golden D-Pad" fill story={{ chapter: 'The finale', index: 0, total: 1 }}>
                <GoldenStory id="golden-d-pad" award={E.goldenDPad} facts={facts} />
            </Slide>

            {year.list.length > 0 && (
                <Slide id="every-handheld" label={`Every handheld of ${E.year}`}>
                    <div className="md:col-span-12">
                        <h2 className={sectionTitle}>Every handheld of {E.year}</h2>
                        <p className="m-0 mt-3 text-ds-body-lg text-fg-secondary">
                            All {year.list.length} we&apos;ve catalogued from this year, oldest first. Pick one for its full specs.
                        </p>
                    </div>
                    <ul className="md:col-span-12 m-0 mt-6 md:mt-8 p-0 list-none grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-4 xl:grid-cols-5 pl-px pt-px">
                        {year.list.map((h) => (
                            <li key={h.slug} className="-ml-px -mt-px">
                                <Link
                                    href={`/consoles/${h.slug}`}
                                    className="group flex items-center gap-3 h-full bg-surface-card border border-line hover:bg-surface-raised pr-3"
                                >
                                    <span className="grid place-items-center shrink-0 w-14 h-14 md:w-16 md:h-16 bg-surface-raised">
                                        {h.image ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img src={h.image} alt="" loading="lazy" className="w-[82%] h-[82%] object-contain" />
                                        ) : (
                                            <span className="font-pixel text-[12px] text-line-strong">{h.name.slice(0, 2)}</span>
                                        )}
                                    </span>
                                    <span className="min-w-0 py-2">
                                        <span className="block font-mono text-[12px] text-fg-muted truncate">{h.brand}</span>
                                        <span className="block text-ds-body font-semibold leading-tight group-hover:text-page">{h.name}</span>
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </Slide>
            )}

            <Slide id="hall-of-fame" label="The hall of fame">
                <h2 className={`md:col-span-12 ${sectionTitle}`}>The hall of fame</h2>
                <p className="md:col-span-12 m-0 mt-3 text-ds-body-lg text-fg-secondary">An ongoing collection of legendary handhelds.</p>
                <div className="md:col-span-12 mt-8 grid grid-cols-1 sm:grid-cols-3 pl-px pt-px">
                    {[...HALL_OF_FAME, { year: E.year + 1 }].map((h) => {
                        const body = (
                            <>
                                <span className="flex items-center justify-between">
                                    <span className={`font-pixel text-[16px] ${'name' in h && h.name ? 'text-page' : 'text-line-strong'}`}>{h.year}</span>
                                    {'slug' in h && h.slug && <ArrowUpRight aria-hidden className="w-4 h-4 text-fg-muted" />}
                                </span>
                                {'name' in h && h.name ? (
                                    <>
                                        <Trophy finish="gold" className="w-10 h-auto mt-5" />
                                        <span className="block mt-4 text-ds-body text-fg-secondary">{h.brand}</span>
                                        <span className="block text-ds-heading font-bold">{h.name}</span>
                                        {h.note && <span className="block mt-2 font-mono text-ds-caption text-fg-muted">{h.note}</span>}
                                    </>
                                ) : (
                                    <span className="block mt-5 text-ds-body text-fg-muted">To be decided</span>
                                )}
                            </>
                        );
                        const cls = '-ml-px -mt-px block bg-surface-card border border-line p-5 md:p-7 min-h-[200px]';
                        return 'slug' in h && h.slug ? (
                            <Link key={h.year} href={`/consoles/${h.slug}`} className={`${cls} hover:bg-surface-raised`}>{body}</Link>
                        ) : (
                            <div key={h.year} className={cls}>{body}</div>
                        );
                    })}
                </div>
                <div className="md:col-span-12 mt-10 flex flex-wrap gap-3">
                    <JumpLink to="opening" className={buttonClass('outline')}>Back to the top</JumpLink>
                    <Link href="/consoles" className={buttonClass('outline')}>All handhelds</Link>
                    <Link href="/arena" className={buttonClass('outline')}>Compare in VS</Link>
                    <Link href="/finder" className={buttonClass('outline')}>Find your handheld</Link>
                </div>
            </Slide>
        </div>
    );
}
