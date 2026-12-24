import Image from 'next/image';

/* The hero's backdrop: handhelds floating around the edges, each bobbing on its own beat. Spots
 * stay clear of the headline and of Bit. */

export type HeroSprite = { slug: string; image: string };

// Phones get eight smaller sprites: five across the top and three in the gap between Bit
// and the "Just added" strip. The two at the sides need the
// margins of a wide window, or they sit on the words.
const SPOTS = [
    'left-[2%] top-[6%] w-16 sm:w-24 md:w-32',
    'left-[23%] top-[5%] md:top-[3%] w-12 sm:w-16 md:w-20',
    'left-[42%] lg:left-[44%] top-[2%] lg:top-[8%] w-14 lg:w-24 md:hidden lg:block',
    'right-[23%] top-[5%] md:top-[4%] w-12 sm:w-16 md:w-20',
    'right-[3%] top-[9%] md:top-[2%] min-[1340px]:top-[9%] w-16 sm:w-20 md:w-24 min-[1340px]:w-28',
    'right-[1%] top-[44%] w-24 hidden min-[1340px]:block',
    'left-[1%] top-[42%] w-20 hidden min-[1340px]:block',
    'left-[5%] bottom-[14%] w-14 sm:w-20 md:w-28',
    'left-[28%] bottom-[14%] w-16 md:w-20 hidden md:block',
    'left-[44%] md:left-[50%] bottom-[14%] md:bottom-[11%] w-14 md:w-24',
    'right-[22%] bottom-[15%] w-16 md:w-20 hidden lg:block',
    'right-[3%] bottom-[14%] w-16 sm:w-24 md:w-32',
];

export default function HeroBackground({ sprites }: { sprites: HeroSprite[] }) {
    return (
        <div aria-hidden className="absolute inset-0 pointer-events-none">
            {sprites.slice(0, SPOTS.length).map((d, i) => (
                <span
                    key={d.slug}
                    className={`absolute aspect-[4/3] motion-safe:animate-[spriteBob_1.8s_steps(2,jump-none)_infinite] ${SPOTS[i]}`}
                    style={{ animationDelay: `${(i * 370) % 1800}ms` }}
                >
                    <Image src={d.image} alt="" fill sizes="128px" className="object-contain" />
                </span>
            ))}
        </div>
    );
}
