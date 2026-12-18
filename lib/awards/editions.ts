/**
 * The Retro Circuit Awards: one entry per yearly edition.
 *
 * Step 1 (Dec 2026) holds only the page frame: words, dates and the year's numbers.
 * Awards, winners and runners-up are added in the next step. Every text here is meant to
 * be rewritten by the owner in their own words before the edition goes live.
 */

export type TrophyFinish = 'gold' | 'silver' | 'neon' | 'bronze';

export interface YearStat {
    value: string;
    label: string;
}

export interface MethodNote {
    title: string;
    body: string;
}

export interface HallOfFameEntry {
    year: number;
    /** Console slug of the Golden D-Pad winner, filled once the edition is decided. */
    winnerSlug?: string;
    winnerName?: string;
}

export interface AwardsEdition {
    year: number;
    title: string;
    tagline: string;
    /** Shipping window that decides who can win, ISO dates. */
    eligibleFrom: string;
    eligibleTo: string;
    /** Empty until the owner writes it; the page shows a marked placeholder on previews. */
    foreword: string[];
    yearHeadline: string;
    stats: YearStat[];
    method: MethodNote[];
    closing: string;
    /** Live on theretrocircuit.com. False keeps the page on preview links only. */
    live: boolean;
}

export const AWARDS_2026: AwardsEdition = {
    year: 2026,
    title: 'The Retro Circuit Awards',
    tagline: 'One year. Dozens of handhelds. A handful of winners.',
    eligibleFrom: '2025-12-01',
    eligibleTo: '2026-12-15',
    foreword: [],
    yearHeadline: '2026 was the year of two screens.',
    stats: [
        { value: '34', label: 'new handhelds on the site' },
        { value: '6', label: 'dual-screen handhelds, more than ever' },
        { value: '4', label: 'still running the 2020 Snapdragon 865' },
        { value: '$65', label: 'cheapest: Anbernic RG SP' },
        { value: '$2,999', label: 'priciest: Ayaneo Next 2' },
    ],
    method: [
        {
            title: 'Who could win',
            body: 'Handhelds on The Retro Circuit that shipped between 1 December 2025 and 15 December 2026. Colours and storage sizes count as one handheld. Announced or preorder-only devices wait for next year.',
        },
        {
            title: 'The shortlist',
            body: 'Built from our data: the Circuit Score, chip tier from public benchmarks, and screen, size, battery and price.',
        },
        {
            title: 'The call',
            body: 'Made by the person who runs the site, with a reason in their own words. Awards that are pure numbers follow the numbers.',
        },
        {
            title: 'The limits',
            body: 'Most of these handhelds were not tested hands-on. Verdicts say where a fact comes from: the maker, a benchmark, a reviewer, owners or us. No brand paid, sent a device for an award or knew before this page went up.',
        },
    ],
    closing: "2026 was a good year to be a handheld gamer. Here's to the next one.",
    live: false,
};

/** Every Golden D-Pad, newest first. Future editions add a line here. */
export const HALL_OF_FAME: HallOfFameEntry[] = [{ year: 2026 }];
