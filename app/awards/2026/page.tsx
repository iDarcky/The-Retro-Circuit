import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from '../../../components/ui/HoverPrefetchLink';
import { notFound } from 'next/navigation';
import { ArrowDown } from 'lucide-react';
import { AWARDS_2026 as E, HALL_OF_FAME, HALL_OF_FAME_INTRO, isOpen, type Award } from '../../../lib/awards/editions';
import { AwardsCountdown } from '../../../components/awards/AwardsCountdown';
import { HallOfFame } from '../../../components/awards/HallOfFame';
import { AwardsSprites } from '../../../components/awards/AwardsSprites';
import { fetchHandheldFacts, type HandheldFacts } from '../../../lib/awards/facts';
import { SHOW_DRAFTS } from '../../../lib/articles';
import { Slide } from '../../../components/awards/Slide';
import { Trophy } from '../../../components/awards/Trophy';
import { AwardsDPad } from '../../../components/awards/AwardsDPad';
import { AwardsTopBar } from '../../../components/awards/AwardsTopBar';
import { StoryProgress } from '../../../components/awards/StoryProgress';
import { JumpLink } from '../../../components/awards/JumpLink';
import { fetchYearStats } from '../../../lib/awards/year-stats';
import { AwardStory, GoldenStory, ShareButton } from '../../../components/awards/AwardStory';
import { AwardsTracker } from '../../../components/awards/AwardsTracker';
import { AwardsScrollFlow } from '../../../components/awards/AwardsScrollFlow';
import type { YearHandheld } from '../../../lib/awards/year-stats';
import { buttonClass } from '../../../components/ds';

// Static. Until the edition is switched on (`live`), only preview links and local builds show it.
// Once live, the live site shows a countdown until `opensAt`, and the page is rebuilt with the
// winners when the countdown asks the site to open it (./open/route.ts).
export const revalidate = false;

export const metadata: Metadata = {
    title: { absolute: `${E.title} ${E.year}` },
    description: `${E.tagline} The best handhelds of ${E.year}, picked by The Retro Circuit.`,
    alternates: { canonical: `/awards/${E.year}` },
    // The countdown is indexed too (owner, 21 Dec), so the page can be found before it opens.
    robots: E.live ? undefined : { index: false, follow: false },
};

/** Preview deployments (and local dev) show where unwritten words go; the live site leaves them out. */
const PREVIEW = process.env.VERCEL_ENV !== 'production';

const sectionTitle = 'm-0 font-pixel text-[clamp(16px,2.2vw,26px)] leading-[1.45]';

/** Where "let us know" and "send us your picks" go. */
const PICKS_MAIL = `mailto:hello@theretrocircuit.com?subject=${encodeURIComponent(`My Golden D-Pad picks for ${E.year}`)}`;

/** `**bold**` in the edition's text becomes a highlighted number; `[words](link)` a link. */
function rich(text: string): ReactNode[] {
    return text.split(/(\*\*.+?\*\*|\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
        const bold = /^\*\*(.+)\*\*$/.exec(part);
        if (bold) return <strong key={i} className="text-page font-bold">{bold[1]}</strong>;
        const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
        if (link) {
            const href = link[2] === 'picks' ? PICKS_MAIL : link[2];
            return <a key={i} href={href} className="text-fg underline decoration-fg-muted underline-offset-4 hover:decoration-fg">{link[1]}</a>;
        }
        return part;
    });
}

const MONTH = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** The year's handhelds by release month, oldest first. */
function byMonth(list: YearHandheld[]): { label: string; items: YearHandheld[] }[] {
    const groups = new Map<string, YearHandheld[]>();
    for (const h of list) {
        const k = h.released.slice(0, 7);
        groups.set(k, [...(groups.get(k) ?? []), h]);
    }
    return [...groups.entries()].map(([k, items]) => ({ label: MONTH.format(new Date(`${k}-01T00:00:00Z`)), items }));
}

const who = (w: { brand?: string; name: string }) => `${w.brand ? `${w.brand} ` : ''}${w.name}`;

/** A chapter: a gold cover, then one full-screen story per award. */
function Chapter({ id, title, blurb, awards, facts }: { id: string; title: string; blurb: string; awards: Award[]; facts: Record<string, HandheldFacts> }) {
    return (
        <>
            <Slide id={id} label={title} className="awards-gold">
                <div className="md:col-span-7 self-center">
                    <p className="m-0 font-mono text-ds-label">{awards.length} awards</p>
                    <h2 className="m-0 mt-3 md:mt-4 font-sans font-black tracking-[-0.055em] leading-[0.86] text-[clamp(44px,9vw,150px)]">{title}</h2>
                    <p className="m-0 mt-4 md:mt-8 max-w-[34ch] text-[clamp(17px,2vw,24px)] font-semibold">{blurb}</p>
                </div>
                <ol className="md:col-start-9 md:col-span-4 self-center m-0 mt-1 md:mt-0 p-0 list-none border-t awards-rule">
                    {awards.map((a, i) => (
                        <li key={a.id}>
                            <JumpLink to={a.id} className="flex items-baseline gap-4 py-[5px] max-md:[@media(max-height:620px)]:py-[3px] md:py-2.5 border-b awards-rule hover:bg-surface-page hover:text-page px-1">
                                <span className="font-mono text-ds-caption w-6 shrink-0">{String(i + 1).padStart(2, '0')}</span>
                                <span className="text-[15px] leading-tight md:text-ds-body md:leading-normal font-semibold">{a.name}</span>
                            </JumpLink>
                        </li>
                    ))}
                </ol>
            </Slide>
            {awards.map((a, i) => (
                <Slide key={a.id} id={a.id} label={a.name} fill story={{ chapter: title, index: i, total: awards.length }}>
                    <AwardStory id={a.id} award={a} index={i} total={awards.length} chapter={title} facts={facts} preview={PREVIEW} />
                </Slide>
            ))}
        </>
    );
}

export default async function Awards2026Page() {
    if (!E.live && !SHOW_DRAFTS) notFound();
    // Before it opens, the live site gets the countdown only: the winners aren't in the page at all.
    // Previews keep the whole page; /awards/2026/countdown shows the countdown there.
    if (!PREVIEW && !isOpen(E)) return <AwardsCountdown edition={E} />;

    const everyAward = [E.goldenDPad, ...E.main, ...E.specials];
    const [facts, year] = await Promise.all([
        fetchHandheldFacts(
            [...everyAward.flatMap((a) => [...a.winners, ...a.nominees]), ...HALL_OF_FAME].flatMap((x) => (x.slug ? [x.slug] : [])),
        ),
        fetchYearStats(E.eligibleFrom, E.eligibleTo, E.stats),
    ]);
    // The year's handhelds float faintly behind a few slides, like the homepage hero.
    const sprites = year.list.flatMap((h) => (h.image ? [h.image] : []));
    // `{count}` in the year text is the catalogued count (the fallback stats' first number offline).
    const count = String(year.count || E.stats[0]?.value || '');

    return (
        <div data-page="best" data-awards className="w-full bg-surface-page text-fg font-sans">
            <AwardsTopBar />
            <AwardsDPad />
            <StoryProgress />
            <AwardsScrollFlow phoneFrom="main-awards" to="golden-d-pad" />
            <AwardsTracker milestones={['the-year', 'main-awards', 'circuit-specials', 'golden-d-pad', 'all-the-winners', 'hall-of-fame']} />

            <Slide id="opening" label="Opening" backdrop={<AwardsSprites sprites={sprites} spots="hero" />}>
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
            <Slide id="welcome" label="Welcome" backdrop={<AwardsSprites sprites={sprites} offset={10} spots="corners" />}>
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

            <Slide id="the-year" label="A year in handhelds" backdrop={<AwardsSprites sprites={sprites} offset={14} spots="corners" />}>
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
                <GoldenStory id="golden-d-pad" award={E.goldenDPad} facts={facts} preview={PREVIEW} />
            </Slide>

            {/* Every winner on one screen, made to be screenshotted and shared. */}
            <Slide id="all-the-winners" label="All the winners">
                {/* One child, so the slide's grid gap doesn't cost height: on a phone it should fit one screenshot. */}
                <div className="md:col-span-12">
                    <div className="flex items-end justify-between gap-4">
                        <div>
                            <h2 className={sectionTitle}>All the winners</h2>
                            <p className="hidden md:block m-0 mt-2 text-ds-body-lg text-fg-secondary">The Retro Circuit&apos;s Golden D-Pad Awards {E.year}, on one screen.</p>
                        </div>
                        <span className="md:hidden">
                            <ShareButton id="all-the-winners" label="Share the winners" title={`All the winners · The Retro Circuit's Golden D-Pad Awards ${E.year}`} />
                        </span>
                        <span className="hidden md:block">
                            <ShareButton id="all-the-winners" label="Share the winners" wide title={`All the winners · The Retro Circuit's Golden D-Pad Awards ${E.year}`} />
                        </span>
                    </div>
                    {/* The Golden D-Pad takes a whole row, so the other awards (16 since the community
                        favourite joined, 21 Dec) fill the grid with no gaps. */}
                    <ol className="m-0 mt-4 md:mt-5 p-0 list-none grid grid-cols-2 md:grid-cols-4 pl-px pt-px">
                        {everyAward.map((a, i) => {
                            const gold = i === 0;
                            const photo = a.winners.length === 1 && (a.winners[0].image ?? (a.winners[0].slug ? facts[a.winners[0].slug]?.image : undefined));
                            return (
                                <li key={a.id} className={`-ml-px -mt-px flex items-center gap-3 border px-2.5 py-2 md:px-3.5 md:py-2 min-w-0 ${gold ? 'col-span-2 md:col-span-4 bg-page border-page text-surface-page' : 'bg-surface-card border-line'}`}>
                                    <span className={`hidden md:grid place-items-center shrink-0 w-14 h-[42px] ${gold ? 'bg-surface-page' : 'bg-surface-raised'}`}>
                                        {photo ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img src={photo} alt="" loading="lazy" className="w-[86%] h-[86%] object-contain" />
                                        ) : (
                                            <Trophy finish="gold" className="w-6 h-auto" />
                                        )}
                                    </span>
                                    <span className="min-w-0">
                                        <span className={`block font-mono text-[12px] md:text-ds-caption leading-snug ${gold ? '' : 'text-fg-muted'}`}>
                                            {a.name}
                                            {gold && <span className="hidden md:inline"> · {a.subtitle}</span>}
                                            {a.tie && ' · a tie'}
                                        </span>
                                        <span className="block mt-0.5 font-bold leading-tight text-[14px] md:text-ds-body-lg">{a.tie ? a.winners.map((w) => w.name).join(', ') : a.winners.map(who).join(' & ')}</span>
                                    </span>
                                </li>
                            );
                        })}
                    </ol>
                    <p className="m-0 mt-3 md:mt-4 flex flex-wrap justify-between gap-x-6 gap-y-1 font-mono text-[12px] md:text-ds-caption text-fg-muted">
                        <span>theretrocircuit.com/awards/{E.year}</span>
                        <a href={PICKS_MAIL} className="text-fg underline decoration-fg-muted underline-offset-4 hover:decoration-fg">Disagree? Send us your picks</a>
                    </p>
                </div>
            </Slide>

            {year.list.length > 0 && (
                <Slide id="every-handheld" label={`Every handheld of ${E.year}`}>
                    <div className="md:col-span-12">
                        <h2 className={sectionTitle}>Every handheld of {E.year}</h2>
                        <p className="m-0 mt-3 text-ds-body-lg text-fg-secondary">
                            All {year.list.length} we&apos;ve catalogued from this year, by release month. Pick one for its full specs.
                        </p>
                    </div>
                    <ol className="md:col-span-12 m-0 mt-6 md:mt-8 p-0 list-none grid grid-cols-2 md:grid-cols-4 xl:grid-cols-5 pl-px pt-px">
                        {byMonth(year.list).map((m) => (
                            <li key={m.label} className="-ml-px -mt-px bg-surface-card border border-line p-3 md:p-4 min-w-0">
                                <h3 className="m-0 flex items-baseline justify-between gap-2 font-mono text-ds-caption">
                                    <span className="text-page">{m.label}</span>
                                    <span className="text-fg-muted">{m.items.length}</span>
                                </h3>
                                <ul className="m-0 mt-2 p-0 list-none">
                                    {m.items.map((h) => (
                                        <li key={h.slug} className="py-0.5">
                                            <Link href={`/consoles/${h.slug}`} className="group block text-[14px] md:text-ds-body leading-snug hover:text-page">
                                                <span className="text-fg-muted group-hover:text-page">{h.brand}</span> <span className="font-semibold">{h.name}</span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </li>
                        ))}
                    </ol>
                </Slide>
            )}

            <Slide id="hall-of-fame" label="The hall of fame" backdrop={<AwardsSprites sprites={sprites} offset={18} spots="corners" />}>
                <h2 className={`md:col-span-12 ${sectionTitle}`}>The hall of fame</h2>
                <div className="md:col-span-8 mt-3">
                    {HALL_OF_FAME_INTRO.map((p, i) => (
                        <p key={i} className={`m-0 ${i ? 'mt-3 text-ds-body' : 'text-ds-body-lg'} text-fg-secondary`}>{p}</p>
                    ))}
                </div>
                <HallOfFame entries={HALL_OF_FAME} nextYear={E.year + 1} facts={facts} preview={PREVIEW} />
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
