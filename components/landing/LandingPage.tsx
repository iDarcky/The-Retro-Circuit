import Link from '../ui/HoverPrefetchLink';
import { loadHomeData } from './home-data';
import JustAdded from './JustAdded';
import Bit from '../brand/Bit';
import HeroBackground from './HeroBackground';
import HomeBento from './HomeBento';
import Newsletter from './Newsletter';
import AwardsStrip from './AwardsStrip';
import { featuredAwards } from '../../lib/awards/badges';
import { Look } from '../look/Look';
import { button, COLUMN } from '../look/styles';

/** The four signal colours set out like a controller's face buttons: the page's small mark.
 * Square, in the same four colours as the logo in the header (DesktopHeader FaceButtons). */
function FaceButtons() {
    const dot = 'w-[11px] h-[11px]';
    return (
        <span aria-hidden className="inline-grid grid-cols-3 gap-[2px] motion-safe:animate-[faceTurn_6s_cubic-bezier(.5,1.8,.5,1)_infinite]">
            <span /><span className={`${dot} bg-[#8b5cf6]`} /><span />
            <span className={`${dot} bg-[#22d3ee]`} /><span /><span className={`${dot} bg-[#ef4444]`} />
            <span /><span className={`${dot} bg-[#fb923c]`} /><span />
        </span>
    );
}

export default async function LandingPage() {
    const data = await loadHomeData();
    // Twelve handhelds spread across the catalogue, so the backdrop shows a mix of shapes.
    const withImg = data.all.filter((d) => d.image);
    const step = Math.max(1, Math.floor(withImg.length / 12));
    const sprites = withImg.filter((_, i) => i % step === 0).slice(0, 12).map((d) => ({ slug: d.slug, image: d.image! }));

    // A gold strip leading to the year's awards: on previews now, on the live site once the
    // edition is live (the countdown first, then the winners; lib/awards/badges.ts).
    const awards = featuredAwards();

    return (
        <Look page="home" tone="violet" className="pb-6 lg:pb-12">
            {awards && <AwardsStrip year={awards.year} href={awards.href} opensAt={awards.opensAt} />}
            {/* Hero: fills the first screen and ends in the "Just added" strip (less the awards strip's 2.75rem when it shows) */}
            <header className={`cp-band relative flex flex-col overflow-hidden bg-band text-band-ink ${awards ? 'min-h-[calc(100svh/var(--zoom,1)-6.25rem)] md:min-h-[calc(100svh/var(--zoom,1)-6.875rem)]' : 'min-h-[calc(100svh/var(--zoom,1)-3.5rem)] md:min-h-[calc(100svh/var(--zoom,1)-4.125rem)]'}`}>
                <HeroBackground sprites={sprites} />

                <div className="relative flex-1 flex items-center">
                    <div className={`w-full ${COLUMN} pt-[104px] pb-[92px] md:py-16 grid md:grid-cols-[1fr_auto] items-center gap-9 md:gap-10`}>
                        {/* Phones: everything centred (owner, 2026-12-06). md and up: left-aligned as before. */}
                        <div className="text-center md:text-left">
                            <div className="mb-6 flex justify-center md:block"><FaceButtons /></div>
                            <h1 className="font-pixel text-[27px] min-[420px]:text-[32px] md:text-[34px] lg:text-[46px] xl:text-[56px] leading-[1.25] tracking-normal">
                                Welcome to<br />the{' '}
                                <span className="text-[#6d3fe0]">Circuit</span>
                                <span aria-hidden="true" className="ds-cursor text-[#6d3fe0]">_</span>
                            </h1>
                            <p className="mt-5 text-[22px] md:text-[28px] leading-[1.25] font-extrabold tracking-[-0.01em]">Every handheld. Every spec.</p>
                            <div className="mt-8 md:mt-10 mx-auto md:mx-0 flex flex-col sm:flex-row items-stretch sm:items-center sm:justify-center md:justify-start gap-4 sm:gap-6 max-w-[320px] sm:max-w-none">
                                {/* Purple, with the corner brackets that grow into a frame on hover (as on the live site) */}
                                <span className="relative group inline-flex">
                                    <span aria-hidden className="absolute -top-2 -left-2 w-3.5 h-3.5 border-t-[3px] border-l-[3px] border-[#6d3fe0] transition-[width,height] duration-500 group-hover:w-[calc(100%+16px)] group-hover:h-[calc(100%+16px)]" />
                                    <span aria-hidden className="absolute -bottom-2 -right-2 w-3.5 h-3.5 border-b-[3px] border-r-[3px] border-[#6d3fe0] transition-[width,height] duration-500 group-hover:w-[calc(100%+16px)] group-hover:h-[calc(100%+16px)]" />
                                    <Link href="/consoles" className={`${button.main} relative w-full`}>Browse handhelds</Link>
                                </span>
                                <Link href="/arena" className={button.bandLine}>Compare two</Link>
                            </div>
                        </div>

                        {/* Bit offers the Finder */}
                        <Link href="/finder" className="group flex items-end justify-center md:flex-col md:items-center gap-5 md:gap-7">
                            <span className="relative order-2 md:order-1 bg-white group-hover:bg-[#6d3fe0] group-hover:text-white transition-colors max-w-[230px] md:max-w-[290px] px-4 py-3 md:px-5 md:py-4 mb-5 md:mb-0 text-[17px] md:text-[20px] leading-[1.35] font-bold">
                                Not sure which to buy? Answer 8 quick questions to find out.
                                {/* stepped pixel tail, pointing at Bit */}
                                <span className="absolute w-2.5 h-2.5 bg-inherit -left-2.5 bottom-5 md:left-1/2 md:-bottom-2.5" />
                                <span className="absolute w-2.5 h-2.5 bg-inherit -left-5 bottom-2.5 md:left-[calc(50%-10px)] md:-bottom-5" />
                            </span>
                            <span className="order-1 md:order-2 md:hidden"><Bit size={116} /></span>
                            <span className="order-1 md:order-2 hidden md:block"><Bit size={270} /></span>
                        </Link>
                    </div>
                </div>

                {data.newest.length > 0 && <JustAdded devices={data.newest} />}
            </header>

            <HomeBento data={data} />

            <Newsletter />
        </Look>
    );
}
