'use client';

/* A player's profile: the coloured top with the counts and the glass shelf, then the games. The
 * player's own page (/profile) and the public one (/u/<name>) are this same page; `tools` is what
 * only the player sees. */

import { useMemo, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import type { Handheld, PlayerGame, PlayerPage } from '../../lib/players/types';
import { newestFirst } from '../../lib/players/types';
import { deviceKey, replays } from '../../lib/players/stats';
import Link from 'next/link';
import Mascot, { mascotColumns } from '../console-v2/Mascot';
import { COLUMN, h1, h2, inlineLink, READ } from '../look/styles';
import Games from './Games';
import HandheldPhoto, { standWidth } from './HandheldPhoto';
import { useHandhelds } from './useHandhelds';
import './shelf.css';

export interface Slot { key: string; handheld: Handheld | null; label: string; games: number; consoleId: string | null }

const keyOf = deviceKey;
const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

export interface OwnTools {
    /** Beside the name. */
    main: ReactNode;
    /** Under the name: who can see the page. */
    seen: ReactNode;
    /** Edit, sign out and so on, at the very end. */
    foot: ReactNode;
    onAddHandheld: () => void;
    onRemoveGame: (g: PlayerGame) => Promise<void>;
    onRateGame: (g: PlayerGame, n: number | null) => Promise<void>;
    onRemoveHandheld: (s: Slot) => void;
    /** Shown while there are no games. */
    empty: ReactNode;
}

const Figure = ({ n, label }: { n: number; label: string }) => (
    <div>
        <div className="text-[38px] lg:text-[52px] leading-none font-extrabold tracking-[-0.02em] tabular-nums">{n.toLocaleString('en-US')}</div>
        <div className="mt-1.5 text-[17px] leading-[1.3]">{label}</div>
    </div>
);
const Fact = ({ label, value, extra }: { label: string; value: string; extra?: string | null }) => (
    <div className="min-w-0 max-w-[340px]">
        <div className="text-[17px] text-band-soft">{label}</div>
        <div className="text-[21px] font-bold break-words">{value}{extra && <span className="text-[17px] font-normal"> on the {extra}</span>}</div>
    </div>
);

export default function ProfileView({ player, games: all, shelf, handhelds: given, tools, share, after }: PlayerPage & {
    /** The public page brings the few it needs; without it the whole catalogue is loaded. */
    handhelds?: Handheld[];
    tools?: OwnTools;
    share?: ReactNode;
    after?: ReactNode;
}) {
    const { list, failed } = useHandhelds(given);
    const byId = useMemo(() => new Map((list ?? []).map((h) => [h.id, h])), [list]);
    const games = useMemo(() => [...all].sort(newestFirst), [all]);
    const times = useMemo(() => replays(all), [all]);
    const [chosen, setChosen] = useState<string | null>(null);

    const slots = useMemo(() => {
        const m = new Map<string, Slot>();
        const slot = (key: string, consoleId: string | null, name: string) => {
            let s = m.get(key);
            if (!s) {
                const h = consoleId ? byId.get(consoleId) ?? null : null;
                s = { key, consoleId, handheld: h, label: h?.short ?? name, games: 0 };
                m.set(key, s);
            }
            return s;
        };
        for (const g of games) slot(keyOf(g), g.console_id, g.device_name).games++;
        // A handheld with no games and no name to show has left the catalogue.
        for (const id of shelf) if (m.has(id) || byId.has(id)) slot(id, id, '');
        return [...m.values()].sort((a, b) => b.games - a.games);
    }, [games, shelf, byId]);

    const current = slots.find((s) => s.key === chosen) ?? null;
    const shown = current ? games.filter((g) => keyOf(g) === current.key) : games;
    const achievements = games.reduce((n, g) => n + (g.achievements_got ?? 0), 0);
    const mastered = games.filter((g) => g.achievements_total && g.achievements_got === g.achievements_total).length;
    const loading = !list && !failed;

    // Empty places that finish the last ledge, counted apart for three and for two to a row.
    const used = slots.length + (tools ? 1 : 0);
    const wide = (3 - (used % 3)) % 3, phone = (2 - (used % 2)) % 2;

    return (
        <div data-page="home" data-look="page" data-tone="violet" className={`relative w-full grow bg-surface-page text-fg ${READ}`}>
            <section aria-label={player.name} className="cp-band bg-band text-band-ink">
                <div className={`${COLUMN} pt-7 lg:pt-[34px] pb-7`}>
                    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
                        <div className="flex items-center gap-5 lg:gap-6 min-w-0">
                            {/* The mascot stands still here: walking would take it into the name. */}
                            <div className="shrink-0 overflow-visible [&_.cp-walk]:animate-none" style={{ width: `calc(${mascotColumns(player.mascot)} * var(--px))`, ['--px' as string]: 'clamp(3.6px, .4vw, 5px)' }}><Mascot kind={player.mascot} /></div>
                            <h1 className={`${h1} min-w-0 ${player.name.length > 12 ? 'text-[34px] lg:text-[60px]' : 'text-[46px] lg:text-[76px]'}`}>{player.name}</h1>
                        </div>
                        {tools?.main ?? share}
                    </div>
                    {tools?.seen}

                    {(games.length > 0 || player.playing_now || player.favourite) && (
                        <div className="mt-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
                            {games.length > 0 && (
                                <div className="flex gap-6 lg:gap-[52px]">
                                    <Figure n={games.length} label={games.length === 1 ? 'game beaten' : 'games beaten'} />
                                    {achievements > 0 && <Figure n={achievements} label="achievements" />}
                                    {mastered > 0 && <Figure n={mastered} label="mastered" />}
                                </div>
                            )}
                            {(player.playing_now || player.favourite) && (
                                <div className="flex flex-wrap gap-x-10 gap-y-3.5 leading-[1.35]">
                                    {player.playing_now && <Fact label="Playing now" value={player.playing_now} extra={player.playing_on} />}
                                    {player.favourite && <Fact label="Favourite game" value={player.favourite} />}
                                </div>
                            )}
                        </div>
                    )}

                    {(tools || slots.length > 0) && (
                        <>
                            <h2 className="mt-10 text-[24px] leading-[1.3] font-bold">{tools ? 'My shelf' : 'The shelf'}</h2>
                            <div className="shelf mt-2" aria-busy={loading}>
                                {slots.map((s) => (
                                    <div key={s.key} className="shelf-slot">
                                        <span className="shelf-pic">
                                            {!loading && (
                                                <span className="shelf-stand" style={{ width: standWidth(s.handheld) }}>
                                                    <HandheldPhoto handheld={s.handheld} className="shelf-photo" />
                                                    {tools && chosen === s.key && <button type="button" className="shelf-x" aria-label={`Take the ${s.label} off my shelf`} onClick={() => tools.onRemoveHandheld(s)}><span><X size={16} strokeWidth={3} aria-hidden="true" /></span></button>}
                                                </span>
                                            )}
                                        </span>
                                        <span className="shelf-rail" aria-hidden="true" />
                                        <button type="button" className="shelf-open mt-3.5 flex justify-center" aria-pressed={chosen === s.key} onClick={() => setChosen(chosen === s.key ? null : s.key)}>
                                            <span className="shelf-name block px-3 lg:px-3.5 pt-1.5 pb-[7px] leading-[1.3]">
                                                <span className="block font-bold break-words">{s.label}</span>
                                                <span className="block text-[17px]">{s.games ? count(s.games, 'game') : 'No games yet'}</span>
                                            </span>
                                        </button>
                                    </div>
                                ))}
                                {tools && (
                                    <button type="button" className="shelf-slot" onClick={tools.onAddHandheld}>
                                        <span className="shelf-pic"><svg viewBox="0 0 12 12" width="44" height="44" shapeRendering="crispEdges" aria-hidden="true" className="mb-7 lg:mb-14"><path fill="var(--buy)" d="M5 1h2v4h4v2H7v4H5V7H1V5h4z" /></svg></span>
                                        <span className="shelf-rail" aria-hidden="true" />
                                        <span className="mt-3.5 pt-1.5 font-bold leading-[1.3]">Add a handheld</span>
                                    </button>
                                )}
                                {Array.from({ length: Math.max(wide, phone) }, (_, i) => (
                                    <div key={i} aria-hidden="true" className="shelf-slot" data-fill={i < wide && i < phone ? undefined : i < wide ? 'wide' : 'phone'}><span className="shelf-pic" /><span className="shelf-rail" /></div>
                                ))}
                            </div>
                            {failed && <p className="mt-4">The photos did not load. Reload the page to try again.</p>}
                        </>
                    )}
                </div>
            </section>

            <section aria-labelledby="games-title" className={`${COLUMN} pt-10 lg:pt-12 pb-12 lg:pb-16`}>
                <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                    <h2 id="games-title" aria-live="polite" className={h2}>{current ? `Beaten on the ${current.label}` : 'Games beaten'}</h2>
                    <div className="flex flex-wrap gap-x-7">
                        {current && <button type="button" onClick={() => setChosen(null)} className={`${inlineLink} min-h-[44px]`}>Show all handhelds</button>}
                        {games.length > 0 && <Link href={tools ? '/profile/stats' : `/u/${player.slug}/${games[0].finished_year}`} prefetch={false} className={`${inlineLink} inline-flex items-center min-h-[44px]`}>{tools ? 'See my stats' : 'See the stats'}</Link>}
                    </div>
                </div>
                {shown.length > 0
                    ? <Games games={shown} handhelds={byId} times={times} onRemove={tools?.onRemoveGame} onRate={tools?.onRateGame} />
                    : current ? <p className="text-fg-secondary">No games on this one yet.</p>
                        : tools?.empty ?? <p className="text-fg-secondary">No games here yet.</p>}
                {after}
                {tools?.foot}
            </section>
        </div>
    );
}
