import Link from 'next/link';
import HandheldPhoto, { standWidth } from '../player/HandheldPhoto';
import '../player/shelf.css';
import './home.css';
import { button, h2, WIDE } from '../look/styles';
import type { ShelfItem } from './home-types';

/** Straight to the sign-up form. Someone who is signed in is sent on to their own profile. */
const JOIN = '/login?new=1';

/** What a profile is, shown instead of told: the glass shelf from a player's page, with an example
 *  on it and one empty place. No prefetch to the sign-up form, because it runs the proxy. */
export default function HomeShelf({ items }: { items: ShelfItem[] }) {
    return (
        <section aria-labelledby="home-shelf" className="cp-band mt-16 lg:mt-28 bg-band text-band-ink">
            <div className={`${WIDE} pt-10 lg:pt-16 pb-10 lg:pb-14`}>
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-x-16 gap-y-6">
                    <div>
                        <h2 id="home-shelf" className={`${h2} !text-band-ink lg:!text-[52px] lg:!leading-[1.05] lg:!tracking-[-0.03em]`}>What’s on your shelf?</h2>
                        <p className="mt-3 max-w-[52ch] lg:text-[20px]">Make a free profile, add the handhelds you own and keep track of the games you beat on them. It’s private until you share it.</p>
                    </div>
                    <Link href={JOIN} prefetch={false} className={`${button.main} shrink-0 self-start lg:self-auto`}>Make my profile</Link>
                </div>
                <ul className="shelf home-shelf !mt-10">
                    {items.map(({ handheld, label, beat, phone }) => (
                        <li key={handheld.slug} className="shelf-slot" data-fill={phone ? undefined : 'wide'}>
                            <Link href={`/consoles/${handheld.slug}`} prefetch={false} className="flex flex-col">
                                <span className="shelf-pic"><span className="shelf-stand" style={{ width: standWidth(handheld) }}><HandheldPhoto handheld={handheld} className="shelf-photo" /></span></span>
                                <span className="shelf-rail" aria-hidden="true" />
                                <span className="mt-4 lg:mt-5 px-1 font-bold leading-[1.3]">{label}</span>
                                <span className="px-1 text-[17px] leading-[1.35]">Beat {beat}</span>
                            </Link>
                        </li>
                    ))}
                    <li className="shelf-slot">
                        <Link href={JOIN} prefetch={false} className="flex flex-col">
                            <span className="shelf-pic"><svg viewBox="0 0 12 12" width="44" height="44" shapeRendering="crispEdges" aria-hidden="true" className="shelf-photo mb-7 lg:mb-14"><path fill="var(--buy)" d="M5 1h2v4h4v2H7v4H5V7H1V5h4z" /></svg></span>
                            <span className="shelf-rail" aria-hidden="true" />
                            <span className="mt-4 lg:mt-5 px-1 font-bold leading-[1.3]">Add yours</span>
                        </Link>
                    </li>
                </ul>
            </div>
        </section>
    );
}
