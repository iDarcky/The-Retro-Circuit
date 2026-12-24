import Link from '../ui/HoverPrefetchLink';
import { ArrowRight } from 'lucide-react';
import { Trophy } from '../awards/Trophy';
import { openingText } from '../../lib/awards/opening';

/** A gold strip at the top of the homepage that leads to the year's awards (owner, 19 Dec 2026).
 * Gold is the awards page's own colour, the same as its Golden D-Pad slide. Until the awards open
 * (`opensAt`) it says when and leads to the countdown (owner, 21 Dec); the homepage is refreshed at
 * the opening, so it then says they're out. */
export default function AwardsStrip({ year, href, opensAt }: { year: number; href: string; opensAt?: string | null }) {
    return (
        <div data-page="best" className="relative z-10 bg-page text-[#17131f]">
            <Link
                href={href}
                data-goatcounter-click={`home-awards-${year}-strip`}
                className="group max-w-[1360px] mx-auto h-11 px-5 lg:px-10 flex items-center justify-between gap-3 leading-none focus-visible:!outline-[#17131f] focus-visible:!outline-offset-[-3px]"
            >
                <span className="flex items-center gap-2.5 min-w-0">
                    <Trophy className="w-[18px] h-5 shrink-0" />
                    <span className="truncate py-1 text-[16px] md:text-[17px]">
                        <span className="font-bold"><span className="hidden sm:inline">The </span>Golden D-Pad Awards<span className="hidden min-[440px]:inline"> {year}</span></span>
                        {opensAt ? (
                            <span className="hidden md:inline">: the winners are revealed on {openingText(opensAt)}.</span>
                        ) : (
                            <span className="hidden md:inline"> are out. Who won handheld of the year?</span>
                        )}
                    </span>
                </span>
                <span className="shrink-0 inline-flex items-center gap-1.5 text-[16px] md:text-[17px] font-bold group-hover:underline underline-offset-4">
                    {opensAt ? (
                        <>
                            <span className="hidden sm:inline">See the countdown</span>
                            <span className="sm:hidden">Countdown</span>
                        </>
                    ) : (
                        <>
                            <span className="hidden sm:inline">See the winners</span>
                            <span className="sm:hidden">See who won</span>
                        </>
                    )}
                    <ArrowRight size={18} strokeWidth={2.5} aria-hidden className="motion-safe:group-hover:translate-x-0.5 motion-safe:transition-transform" />
                </span>
            </Link>
        </div>
    );
}
