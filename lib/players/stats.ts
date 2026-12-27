import { MONTHS, type PlayerGame } from './types';

/* The numbers of a player's stats page: one year, or everything. Counted from the games, nothing
 * is stored. */

export type Span = number | 'all';
export interface Column { key: string; label: string; short: string; n: number }
export interface DeviceCount { key: string; consoleId: string | null; name: string; n: number }
export interface SystemCount { name: string; n: number }
export interface Stats {
    games: PlayerGame[];
    /** Months of a year, or the years of everything (the last twelve that have a game). */
    columns: Column[];
    /** Games whose month is not known; they are in no column. */
    noMonth: number;
    devices: DeviceCount[];
    systems: SystemCount[];
}

/** One handheld on the shelf: ours by id, any other by its name. */
export const deviceKey = (g: Pick<PlayerGame, 'console_id' | 'device_name'>) => g.console_id ?? `name:${g.device_name.toLowerCase()}`;

/** The years with a game in them, the latest first. */
export const yearsOf = (games: Pick<PlayerGame, 'finished_year'>[]) => [...new Set(games.map((g) => g.finished_year))].sort((a, b) => b - a);

/** "2026" or "all" from an address, or null. */
export const spanOf = (s: string): Span | null => (s === 'all' ? 'all' : /^(19|20)\d\d$/.test(s) ? Number(s) : null);

export function playerStats(all: PlayerGame[], span: Span): Stats {
    const games = span === 'all' ? all : all.filter((g) => g.finished_year === span);
    const devices = new Map<string, DeviceCount>(), systems = new Map<string, SystemCount>();
    for (const g of games) {
        const key = deviceKey(g);
        const d = devices.get(key) ?? { key, consoleId: g.console_id, name: g.device_name, n: 0 };
        d.n++;
        devices.set(key, d);
        const s = systems.get(g.system) ?? { name: g.system, n: 0 };
        s.n++;
        systems.set(g.system, s);
    }
    const most = <T extends { name: string; n: number }>(m: Map<string, T>) => [...m.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
    const columns: Column[] = span === 'all'
        ? yearsOf(games).slice(0, 12).reverse().map((y) => ({ key: String(y), label: String(y), short: `’${String(y).slice(2)}`, n: games.filter((g) => g.finished_year === y).length }))
        : MONTHS.map((m, i) => ({ key: m, label: m.slice(0, 3), short: m[0], n: games.filter((g) => g.finished_month === i + 1).length }));
    return { games, columns, noMonth: span === 'all' ? 0 : games.filter((g) => !g.finished_month).length, devices: most(devices), systems: most(systems) };
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

/** "70 games beaten on 8 handhelds". A phone or a PS4 makes them devices. */
export function statsLine(s: Stats): string {
    const word = s.devices.every((d) => d.consoleId) ? 'handheld' : 'device';
    return `${plural(s.games.length, 'game')} beaten on ${plural(s.devices.length, word)}`;
}
export const spanTitle = (span: Span) => (span === 'all' ? 'all years' : String(span));
