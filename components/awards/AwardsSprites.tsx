/**
 * The year's handhelds floating faintly behind a slide, like the homepage hero (owner, 18 Dec):
 * each sprite bobs on its own beat (spriteBob in globals.css, motion-safe only).
 * "hero" fills the edges around the opening's title and trophy; "corners" keeps to the four
 * corners, which the centred content of the other slides leaves free.
 */
const SPOTS = {
    hero: [
        'left-[2%] top-[5%] w-16 sm:w-24 md:w-32',
        'left-[26%] top-[3%] w-12 sm:w-16 md:w-20',
        'left-[46%] top-[7%] w-14 md:w-20 hidden md:block',
        'right-[26%] top-[4%] w-12 sm:w-16 md:w-20',
        'right-[3%] top-[8%] w-16 sm:w-20 md:w-28',
        'left-[4%] bottom-[16%] w-14 sm:w-20 md:w-28 hidden sm:block',
        'left-[30%] bottom-[5%] w-16 md:w-20 hidden md:block',
        'right-[30%] bottom-[6%] w-14 md:w-20',
        'right-[3%] bottom-[12%] w-16 sm:w-24 md:w-28',
    ],
    corners: [
        'left-[2%] top-[4%] w-12 md:w-20',
        'right-[2%] top-[6%] w-12 md:w-24',
        'left-[3%] bottom-[5%] w-14 md:w-20 hidden md:block',
        'right-[8%] bottom-[4%] w-12 md:w-20 hidden md:block',
    ],
};

export function AwardsSprites({ sprites, spots, offset = 0 }: { sprites: string[]; spots: keyof typeof SPOTS; offset?: number }) {
    if (!sprites.length) return null;
    return (
        <div aria-hidden className="absolute inset-0 pointer-events-none overflow-hidden">
            {SPOTS[spots].map((spot, i) => (
                <span
                    key={spot}
                    className={`absolute aspect-[4/3] opacity-[0.16] motion-safe:animate-[spriteBob_1.8s_steps(2,jump-none)_infinite] ${spot}`}
                    style={{ animationDelay: `${(i * 370) % 1800}ms` }}
                >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={sprites[(offset + i) % sprites.length]} alt="" loading="lazy" className="w-full h-full object-contain" />
                </span>
            ))}
        </div>
    );
}
