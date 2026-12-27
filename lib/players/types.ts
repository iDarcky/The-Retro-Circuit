import type { Kind } from '../../components/console-v2/kind';
import type { PhotoMeta } from '../images/photo-meta';

/* Player profiles: the shapes and the small rules both sides share. The tables and who may read
 * them are in supabase/migrations/20261224160000_player_profiles.sql. */

export interface Player {
    id: string;
    name: string;
    /** The name in small letters: the address of the public page, /u/<slug>. */
    slug: string;
    mascot: Kind;
    is_public: boolean;
    playing_now: string | null;
    playing_on: string | null;
    favourite: string | null;
}

export interface PlayerGame {
    id: string;
    title: string;
    system: string;
    console_id: string | null;
    device_name: string;
    finished_year: number;
    finished_month: number | null;
    achievements_got: number | null;
    achievements_total: number | null;
    /** One to five stars, or null: not rated. */
    rating: number | null;
}

/** A published handheld as the shelf and the pickers need it (/handhelds.json). */
export interface Handheld {
    id: string;
    slug: string;
    /** With the brand: "Retroid Pocket 6". */
    name: string;
    /** Without it, for the shelf's labels. */
    short: string;
    photo: { url: string; meta: PhotoMeta | null } | null;
}

export interface PlayerPage { player: Player; games: PlayerGame[]; shelf: string[] }

export const PLAYER_COLUMNS = 'id, name, slug, mascot, is_public, playing_now, playing_on, favourite';
export const GAME_COLUMNS = 'id, title, system, console_id, device_name, finished_year, finished_month, achievements_got, achievements_total, rating';

export const NAME_RULE = /^[A-Za-z0-9][A-Za-z0-9_-]{2,19}$/;
/** What is wrong with a name, or null. */
export function nameProblem(name: string): string | null {
    if (name.length < 3) return 'Your name needs at least 3 characters.';
    if (name.length > 20) return 'Your name can have 20 characters at most.';
    if (!NAME_RULE.test(name)) return 'Use letters, numbers, - and _ only, and start with a letter or a number.';
    return null;
}

export const PASSWORD_MIN = 10;

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "Dec 2026", or "2006" when the month is not known. */
export const finishedLabel = (g: Pick<PlayerGame, 'finished_year' | 'finished_month'>) => (
    g.finished_month ? `${MONTHS[g.finished_month - 1].slice(0, 3)} ${g.finished_year}` : String(g.finished_year)
);

export const SYSTEMS = [
    'Game Boy', 'Game Boy Color', 'Game Boy Advance', 'Nintendo DS', 'Nintendo 3DS', 'Switch', 'Switch 2',
    'NES', 'SNES', 'Nintendo 64', 'GameCube', 'Wii', 'Wii U', 'Virtual Boy',
    'PS1', 'PS2', 'PS3', 'PS4', 'PS5', 'PSP', 'PS Vita',
    'Master System', 'Game Gear', 'Mega Drive / Genesis', 'Saturn', 'Dreamcast',
    'Xbox', 'Xbox 360', 'Xbox One', 'Neo Geo', 'Neo Geo Pocket', 'PC Engine', 'WonderSwan', 'Atari', 'Arcade',
    'PC', 'Android', 'Java phone', 'PICO-8', 'Other',
] as const;

export const FIRST_YEAR = 1972;

/** Newest first; a game without a month goes after the ones that have one. */
export const newestFirst = (a: PlayerGame, b: PlayerGame) => (
    b.finished_year - a.finished_year || (b.finished_month ?? 0) - (a.finished_month ?? 0) || a.title.localeCompare(b.title)
);
