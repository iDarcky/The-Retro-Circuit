/**
 * The Retro Circuit's Golden D-Pad Awards: one entry per yearly edition.
 *
 * Words, picks and numbers all live here so the page code never needs touching to change them.
 * The intro, disclaimer, year text and every `why` are the owner's own words. Winners are the owner's picks;
 * the other nominees on each card are suggestions for the owner to keep or swap.
 */

export type TrophyFinish = 'gold' | 'silver' | 'neon' | 'bronze';

export interface YearStat {
    value: string;
    label: string;
}

/** A handheld (or a brand) on an award card. `slug` links to its console page. */
export interface Entry {
    name: string;
    brand?: string;
    slug?: string;
    /** A short line under the name, e.g. "Most devices". */
    note?: string;
    /**
     * Our own photo for this handheld, e.g. '/awards/2026/retroid-pocket-6.webp' (a file in
     * public/awards/2026/). Without one, the console's catalogue image is used.
     */
    image?: string;
}

export interface Award {
    id: string;
    name: string;
    /** The plain-words meaning, e.g. "Manufacturer of the year". */
    subtitle?: string;
    /** One winner, or more than one when the award is shared. */
    winners: Entry[];
    /** Shown alongside the winner before the reveal. Empty for single-pick specials. */
    nominees: Entry[];
    /** The nominees all won. Before the reveal it looks like any other award, so it stays a surprise. */
    tie?: boolean;
    /** Why it won, in the owner's words. Shown in the "Why it won" sheet after the reveal. */
    why?: string[];
}

/** What to call a shared award, e.g. "three-way tie". */
export const tieName = (a: Award) => `${a.winners.length === 2 ? 'two' : a.winners.length === 3 ? 'three' : a.winners.length}-way tie`;

export interface HallOfFameEntry {
    year: number;
    name?: string;
    brand?: string;
    slug?: string;
    note?: string;
    /** Our own photo, as on Entry. */
    image?: string;
    /** Why it is in the hall of fame, in the owner's words. Shown in the details sheet. */
    why?: string[];
}

/**
 * What the hall of fame is, shown under its title. DRAFT by Claude (18 Dec 2026) for the owner
 * to rewrite in their own words.
 */
export const HALL_OF_FAME_INTRO = [
    'Every year, one handheld goes into the hall of fame: the Golden D-Pad winner, the one we think the year will be remembered for.',
    "We started a year early. The Retro Circuit didn't exist in 2025, so the Ayn Thor gets an honorary place for the year before we began.",
];

export interface AwardsEdition {
    year: number;
    title: string;
    tagline: string;
    /** Shipping window that decides who can win, ISO dates. */
    eligibleFrom: string;
    eligibleTo: string;
    intro: string[];
    disclaimer: string[];
    /** The year text. `**bold**` marks the numbers; `{count}` becomes the catalogued count; `[words](picks)` links to the picks email. */
    year_text: string[];
    stats: YearStat[];
    goldenDPad: Award;
    main: Award[];
    specials: Award[];
    /** Live on theretrocircuit.com. False keeps the page on preview links only. */
    live: boolean;
    /**
     * When a live edition opens, as an ISO time. Until then the live site shows a countdown and
     * nothing else: no winners in the page, the homepage strip, the console badges or the sitemap.
     */
    opensAt?: string;
}

/**
 * Whether the live site shows the edition's winners yet. Call it while rendering, never at the top
 * of a module: static pages are rendered again when the edition opens (app/awards/2026/open).
 */
export function isOpen(e: AwardsEdition, now = Date.now()): boolean {
    return e.live && (!e.opensAt || now >= Date.parse(e.opensAt));
}

const e = (brand: string, name: string, slug?: string, note?: string): Entry => ({ brand, name, slug, note });

export const AWARDS_2026: AwardsEdition = {
    year: 2026,
    title: "The Retro Circuit's Golden D-Pad Awards",
    tagline: 'The good, the bad and the... weird?',
    eligibleFrom: '2025-12-01',
    eligibleTo: '2026-12-15',
    intro: [
        "Welcome to the very first edition of The Retro Circuit's Golden D-Pad Awards!",
        "This is the first year of The Retro Circuit, and we'd like to start a new tradition: celebrating the handhelds that made us excited, got us playing, surprised us, and sometimes left us scratching our heads.",
        'From genuinely impressive devices to questionable decisions and wonderfully weird experiments, 2026 had a little bit of everything. So, with a pinch of nostalgia, a healthy dose of opinions and plenty of wow, here are our picks for the year.',
    ],
    disclaimer: [
        "We haven't personally tested these devices (hopefully, that's something we can change next year!). Our selections are based on research, published reviews, specifications, community feedback and, ultimately, our own editorial judgement.",
        "Nobody paid to be included, no manufacturer sponsored these awards, and nobody knew about the list in advance. Let's be honest, we're still introducing ourselves to the world!",
        "These are our opinions, not an absolute verdict on the entire handheld market. You might agree with some choices, disagree with others, or wonder how on earth we came up with them. That's part of the fun.",
    ],
    year_text: [
        'Approximately **60 handhelds** were released in 2026, and **{count} of them** are already catalogued here on The Retro Circuit.',
        "We've picked some of the year's most impressive devices, celebrated a few unexpected favourites and made room for some less conventional awards along the way.",
        "So, without further ado, let's get to the winners!",
        "And if you think we've missed a device or got something completely wrong, [let us know](picks). We'd love to hear what your picks would have been.",
    ],
    // Counted from the catalogue when the page is built (lib/awards/year-stats.ts). These are the
    // numbers on 23 Dec 2026, shown only if the database can't be reached at that moment.
    stats: [
        { value: '42', label: 'handhelds from this year in our catalogue' },
        { value: '18', label: 'brands released at least one' },
        { value: '9', label: 'from Anbernic, the busiest brand' },
        { value: '6', label: 'dual-screen handhelds' },
        { value: '9', label: 'with an OLED screen' },
        { value: '9', label: 'cost under $100 at launch' },
        { value: '$65', label: 'cheapest: Anbernic RG SP' },
        { value: '$5,299', label: 'priciest: Ayaneo Next 2' },
        { value: '167 g', label: 'lightest: Anbernic RG Rotate' },
    ],
    goldenDPad: {
        id: 'golden-d-pad',
        name: 'The Golden D-Pad',
        subtitle: 'Handheld of the year',
        winners: [e('Retroid', 'Pocket 6', 'retroid-pocket-6')],
        // Nominees: the year's other big winners. The Ayn Odin 3 was here, but it shipped in Nov 2025, before the window.
        nominees: [e('MINILOONG', 'Pocket 1', 'miniloong-pocket-1'), e('Retroid', 'Pocket Duo', 'retroid-pocket-duo'), e('Retroid', 'Pocket Nova', 'retroid-pocket-nova')],
    },
    main: [
        {
            id: 'best-value',
            name: 'Best value',
            winners: [e('MINILOONG', 'Pocket 1', 'miniloong-pocket-1')],
            // Nominees confirmed by the owner, 23 Dec (the RG DS Plus replaced the Mangmi Air Y).
            nominees: [e('Anbernic', 'RG DS Plus', 'rg-ds-plus'), e('Anbernic', 'RG SP', 'anbernic-rg-sp')],
            why: [
                "The MiniLoong Pocket 1 came as a surprise this year and quickly made its mark in the budget handheld market. Its 120Hz display is an impressive feature at this price point, where compromises are usually expected. But that's not all: its modular design, featuring a removable D-pad hidden beneath a magnetic faceplate, gives it a little extra personality and flexibility.",
                "Finding the optional accessories can be a challenge, but that doesn't take away from what's already on offer. If you can get your hands on one for around $70, the MiniLoong Pocket 1 is an easy recommendation for anyone looking to get started with retro handhelds without spending a fortune.",
            ],
        },
        {
            id: 'best-pocketable',
            name: 'Best pocketable',
            winners: [e('Ayaneo', 'Pocket Micro 2', 'ayaneo-pocket-micro-2')],
            nominees: [e('Anbernic', 'RG Rotate', 'anbernic-rg-rotate'), e('Anbernic', 'RG SP', 'anbernic-rg-sp')],
            why: [
                'This might come as a surprise, especially considering its price and how difficult it can be to find, but the AYANEO Pocket Micro 2 is my ultimate pocketable handheld of 2026.',
                'What makes it so special is just how much AYANEO managed to fit into such a small device. Having two TMR sticks in a handheld this compact is already impressive, but combine that with its excellent CNC-machined aluminium middle frame, great build quality and beautiful display, and you have something quite special.',
                "It's also no slouch when it comes to performance, comfortably handling demanding systems like PS2, GameCube and Wii U, with the added benefit of upscaled resolutions.",
                "It's certainly not the cheapest way to get into retro gaming, nor the easiest handheld to get your hands on. But if portability without sacrificing too much performance is your priority, the Pocket Micro 2 is hard to beat.",
            ],
        },
        {
            id: 'best-dual-screen',
            name: 'Best dual-screen handheld',
            winners: [e('Retroid', 'Pocket Duo', 'retroid-pocket-duo')],
            nominees: [e('Anbernic', 'RG DDS', 'rg-dds'), e('Anbernic', 'RG DS Plus', 'rg-ds-plus')],
            why: [
                'The Retroid Pocket Duo is the bigger brother of the Pocket Duo Lite, and it brings some meaningful improvements to the table. Most notably, it upgrades to an AMOLED display, sharing the same excellent screen found in the Retroid Pocket Nova. That means vibrant colours, deep blacks and a viewing experience that makes both screens a pleasure to use.',
                "So why does it take the crown over the Anbernic RG DDS? Well, it's cheaper, lighter and offers better displays. While the RG DDS has a more powerful processor, the performance difference isn't enough to justify the extra cost for most users. The Pocket Duo simply strikes a better balance between performance, portability and price.",
                "There's also something to be said about the overall experience. A dual-screen handheld is about more than just having two displays squeezed into one device. Screen quality, weight and everyday usability all matter, especially when you're carrying it around or playing for extended periods. Retroid gets that balance right.",
                'The RG DDS and RG DS Plus are certainly worthy contenders, but the Pocket Duo makes a stronger case as the all-round dual-screen package of the year.',
            ],
        },
        {
            id: 'best-handheld-pc',
            name: 'Best handheld PC',
            winners: [e('Asus', 'ROG Xbox Ally X20', 'asus-rog-xbox-ally-x20')],
            nominees: [e('MSI', 'Claw A8', 'msi-claw-a8'), e('OneXPlayer', 'OneXFly Apex', 'one-netbook-onexfly-apex')],
            why: [
                "The ASUS ROG Xbox Ally X20 might not be the most powerful handheld PC released this year, but it strikes a balance between price and performance that's so hard to ignore.",
                "There's a lot to like here. The screen is excellent, the TMR sticks are a welcome addition, battery life is impressive, and the ergonomics make it a particularly comfortable device to hold. The speakers deserve a special mention too, with Joey from Joey's Retro Handhelds even considering them among the best he's heard on a handheld.",
                "Sure, if raw performance is your top priority and money is no object, there are more powerful alternatives out there. But that's not the whole story. The Ally X20 gets so many of the fundamentals right, from its controls and comfort to its display, audio and battery life, making it a fantastic all-round package.",
                "And that's ultimately why it takes home this year's Best Handheld PC award. It might not win every individual specification battle, but it gets the overall experience right.",
            ],
        },
        {
            id: 'best-design',
            name: 'Best design',
            winners: [e('Ayaneo', 'Pocket VERT', 'ayaneo-pocket-vert')],
            // Nominees from the owner, 23 Dec (they replaced the Brick Pro and the Pocket Duo).
            nominees: [e('Anbernic', 'RG Rotate', 'anbernic-rg-rotate'), e('Ayaneo', 'Pocket Micro 2', 'ayaneo-pocket-micro-2')],
            why: [
                'This might be one of the most subjective awards of the year, but for me, the AYANEO Pocket VERT is easily one of the most beautiful handhelds released in 2026.',
                "There's something about its clean, premium aesthetic that really caught my attention. The absence of analogue sticks gives it a particularly tidy look, while the trackpad, despite not being everyone's favourite control solution, blends surprisingly well into the overall design. And that red colour? Chef's kiss.",
                "It's not completely perfect, though. Those three buttons at the bottom make the device look a little longer than I'd like, slightly disrupting what would otherwise be a very clean silhouette. But that's a relatively minor complaint.",
                "The Pocket VERT is one of those devices that makes you want to own it simply because of how it looks. And honestly, it's definitely on my personal handheld wishlist.",
            ],
        },
        {
            id: 'best-display',
            name: 'Best display',
            // A three-way tie (owner, 24 Dec). The notes are short versions of the owner's text.
            tie: true,
            winners: [
                { ...e('Ayaneo', 'Next 2', 'ayaneo-next-2'), note: 'The best money can buy' },
                { ...e('Retroid', 'Pocket 6', 'retroid-pocket-6'), note: 'For wider-screen gaming' },
                { ...e('Retroid', 'Pocket Nova', 'retroid-pocket-nova'), note: 'For classic 4:3 retro' },
            ],
            nominees: [],
            why: [
                "If you're looking for the absolute best screen released this year, the AYANEO Next 2 deserves a place in the conversation. But if we're talking about handhelds that are a little more accessible, the crown goes to a tie between the Retroid Pocket Nova and the Retroid Pocket 6.",
                "Both pack gorgeous, crisp 120Hz AMOLED panels, but they're built with different gaming experiences in mind. The Pocket Nova is the obvious choice if your library leans towards classic 4:3 retro titles, while the Pocket 6 is better suited to wider-screen gaming, making it a great fit for PSP, Switch, Android games and cloud streaming.",
                "Of course, we can't overlook the AYANEO Next 2. It takes things to another level with its high-end display experience, with an amazing 165Hz OLED 2400x1504 9.06\", although it also comes with a price tag that puts it in a different league altogether.",
                "Ultimately, we couldn't settle on just one winner. Whether you're after the best display money can buy or a gorgeous AMOLED panel at a more reasonable price, 2026 gave us some fantastic options.",
            ],
        },
        {
            id: 'best-retro-performance',
            name: 'Best retro performance',
            winners: [e('Retroid', 'Pocket Nova', 'retroid-pocket-nova')],
            nominees: [e('Anbernic', 'RG477V', 'anbernic-rg-477v'), e('Ayaneo', 'Pocket VERT', 'ayaneo-pocket-vert')],
        },
        {
            id: 'mad-scientist',
            name: 'The Mad Scientist award',
            winners: [e('Abxylute', '3D One', 'abxylute-3d-one')],
            nominees: [e('Anbernic', 'RG Rotate', 'anbernic-rg-rotate'), e('KONKR', 'Pocket Block', 'konkr-pocket-block')],
        },
        {
            id: 'biggest-surprise',
            name: 'Biggest surprise',
            winners: [e('MINILOONG', 'Pocket 1', 'miniloong-pocket-1')],
            nominees: [e('Mangmi', 'Air X Pro', 'air-x-pro'), e('Retroid', 'Pocket Duo Lite', 'retroid-pocket-duo-lite')],
        },
        {
            id: 'flop-of-the-year',
            name: 'Flop of the year',
            winners: [e('Anbernic', 'RG DS', 'anbernic-rg-ds')],
            nominees: [],
        },
    ],
    specials: [
        {
            id: 'brand-that-never-sleeps',
            name: 'The Brand That Never Sleeps',
            subtitle: 'Manufacturer of the year',
            winners: [
                { name: 'Anbernic', note: 'For the most devices' },
                { name: 'Retroid', note: 'For the best ones' },
            ],
            nominees: [],
        },
        {
            id: 'deja-vu',
            name: 'The Déjà Vu award',
            winners: [e('KONKR', 'Pocket Advance', 'konkr-pocket-advance')],
            nominees: [],
        },
        {
            id: 'most-expensive-tetris',
            name: 'Most expensive way to play Tetris',
            winners: [e('Ayaneo', 'Next 2', 'ayaneo-next-2', '$5,299')],
            nominees: [],
        },
        {
            id: 'funniest-name',
            name: 'Funniest name',
            winners: [e('Trimui', 'Brick Hammer Pro U', 'trimui-brick-hammer-pro-u')],
            nominees: [],
        },
        {
            id: 'most-improved',
            name: 'Most improved manufacturer',
            winners: [{ name: 'Anbernic' }],
            nominees: [],
        },
        {
            // Owner, 21 Dec: the handheld most searched for and looked up on the site. Ranked by
            // Google searches and clicks to our pages (Search Console, 17 Nov to 14 Dec) and shop
            // clicks from console pages (outbound_clicks); the Pocket 6 led all three. The other two
            // are the owner's order; they only show as nominees, listed by name.
            id: 'community-favourite',
            name: 'Community favourite',
            subtitle: 'The handheld you looked up the most',
            winners: [e('Retroid', 'Pocket 6', 'retroid-pocket-6')],
            nominees: [e('Ayaneo', 'Pocket Micro 2', 'ayaneo-pocket-micro-2'), e('Retroid', 'Pocket Nova', 'retroid-pocket-nova')],
        },
    ],
    live: true,
    // Wednesday 23 December 2026, 18:00 UK time (owner, 21 Dec; 20:00 in Romania). A countdown until then.
    opensAt: '2026-12-23T18:00:00Z',
};

/**
 * The hall of fame: an ongoing collection of legendary handhelds, one per year.
 * 2025 had no awards, so the AYN Thor stands in as the device that most likely would have won.
 */
export const HALL_OF_FAME: HallOfFameEntry[] = [
    { year: 2025, brand: 'Ayn', name: 'Thor', slug: 'ayn-thor', note: 'Honorary: the 2025 Golden D-Pad we never gave' },
    { year: 2026, brand: 'Retroid', name: 'Pocket 6', slug: 'retroid-pocket-6' },
];
