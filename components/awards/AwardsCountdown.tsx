import type { AwardsEdition } from '../../lib/awards/editions';
import { fetchYearStats } from '../../lib/awards/year-stats';
import { Slide } from './Slide';
import { Trophy } from './Trophy';
import { AwardsTopBar } from './AwardsTopBar';
import { AwardsSprites } from './AwardsSprites';
import { CountdownClock } from './CountdownClock';

/** The site's own time zone: the opening time is announced in it. */
const ZONE = 'Europe/Bucharest';
const DAY = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: ZONE });
const TIME = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: ZONE });

/**
 * What the awards page shows on the live site until the edition opens (owner, 20 Dec 2026): the
 * opening screen with a countdown, so teasers have somewhere to point. Nothing else is rendered,
 * so the winners aren't in the page's code either.
 */
export async function AwardsCountdown({ edition: E }: { edition: AwardsEdition }) {
    const opensAt = E.opensAt!;
    const year = await fetchYearStats(E.eligibleFrom, E.eligibleTo, E.stats);
    const sprites = year.list.flatMap((h) => (h.image ? [h.image] : []));
    const at = Date.parse(opensAt);

    return (
        <div data-page="best" data-awards className="w-full bg-surface-page text-fg font-sans">
            <AwardsTopBar sections={false} />
            <Slide id="opening" label="Coming soon" backdrop={<AwardsSprites sprites={sprites} spots="hero" />}>
                {/* On phones the trophy only fits on taller screens: the countdown matters more. */}
                <div className="md:hidden [@media(max-height:719px)]:hidden">
                    <Trophy finish="gold" className="awards-rise w-16 h-auto" title="The Golden D-Pad trophy" />
                </div>
                <div className="md:col-span-8 md:row-start-1">
                    <h1 className="awards-rise m-0 font-sans font-black tracking-[-0.05em] leading-[0.88] text-[clamp(40px,12.5vw,72px)] [@media(max-height:620px)]:text-[38px] md:text-[clamp(44px,6.6vw,108px)] md:[@media(max-height:620px)]:text-[clamp(44px,6.6vw,108px)]">
                        The Retro Circuit&apos;s
                        <br />
                        <span className="text-page">Golden D&#8209;Pad</span>
                        <br />
                        Awards {E.year}
                    </h1>
                    <p className="awards-rise m-0 mt-4 md:mt-7 text-[clamp(20px,5.6vw,28px)] md:text-[clamp(20px,2.4vw,28px)] leading-snug font-semibold">{E.tagline}</p>
                    <p className="awards-rise m-0 mt-2 md:mt-3 text-ds-body md:text-ds-body-lg text-fg-secondary">
                        The winners are revealed on {DAY.format(at)} at {TIME.format(at)}, Romania time.
                    </p>
                    <CountdownClock opensAt={opensAt} year={E.year} zone={ZONE} />
                </div>
                <div className="hidden md:block md:col-start-9 md:col-span-4 md:row-start-1 self-center justify-self-end w-full max-w-[320px]">
                    <Trophy finish="gold" className="awards-rise w-full h-auto" title="The Golden D-Pad trophy" />
                </div>
            </Slide>
        </div>
    );
}
