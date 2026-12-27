'use client';

/* A player's year in games (or every year): how many, when, on what and for which system. The
 * player's own page (/profile/stats) and the public one (/u/<name>/<year>) are this same page. The
 * public one links to the other years; the player's own switches in place. */

import { useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import type { Handheld, Player, PlayerGame } from '../../lib/players/types';
import { newestFirst } from '../../lib/players/types';
import { bestRated, plural, playerStats, replays, spanTitle, statsLine, yearsOf, type Span } from '../../lib/players/stats';
import { playerCardAlt, renderPlayerCard } from '../../lib/share/player-card';
import { COLUMN, crumb, h1, h2, inlineLink, READ, button } from '../look/styles';
import ShareImageButton from '../share/ShareImageButton';
import Games from './Games';
import HandheldPhoto from './HandheldPhoto';
import { Stars } from './Stars';
import { useHandhelds } from './useHandhelds';

const SHOWN = 8;
const Bar = ({ n, most }: { n: number; most: number }) => (
    <span aria-hidden="true" className="block h-3 bg-track"><span className="block h-3 bg-link" style={{ width: `${(100 * n) / most}%` }} /></span>
);
const More = ({ n, onClick }: { n: number; onClick: () => void }) => (
    n > 0 ? <button type="button" onClick={onClick} className={`${inlineLink} mt-2 min-h-[44px]`}>Show {n} more</button> : null
);

export default function StatsView({ player, games: all, span: first, handhelds: given, own = false, after }: {
    player: Player;
    games: PlayerGame[];
    span: Span;
    handhelds?: Handheld[];
    own?: boolean;
    after?: ReactNode;
}) {
    const { list, failed } = useHandhelds(given);
    const byId = useMemo(() => new Map((list ?? []).map((h) => [h.id, h])), [list]);
    const [span, setSpan] = useState<Span>(first);
    const [allDevices, setAllDevices] = useState(false);
    const [allSystems, setAllSystems] = useState(false);
    const years = useMemo(() => yearsOf(all), [all]);
    const stats = useMemo(() => playerStats([...all].sort(newestFirst), span), [all, span]);
    const times = useMemo(() => replays(all), [all]);
    const best = useMemo(() => bestRated(stats.games, 5), [stats]);
    const spans: Span[] = years.length > 1 ? [...years, 'all'] : years;
    const ready = !!list || failed;

    const most = Math.max(1, ...stats.columns.map((c) => c.n));
    // A tall month gets thinner squares, so the band keeps its height.
    const unit = Math.min(16, 144 / most), gap = unit > 6 ? 3 : unit > 3 ? 1 : 0;
    const devices = allDevices ? stats.devices : stats.devices.slice(0, SHOWN);
    const systems = allSystems ? stats.systems : stats.systems.slice(0, SHOWN);
    const title = own ? (span === 'all' ? 'All my games' : `My ${span}`) : span === 'all' ? 'Every game so far' : String(span);

    const pick = (s: Span) => {
        setSpan(s);
        setAllDevices(false);
        setAllSystems(false);
        window.history.replaceState(null, '', `/profile/stats?year=${s}`);
    };
    const tab = (on: boolean) => `inline-flex items-center justify-center min-w-[76px] min-h-[48px] px-3.5 border-2 border-band-ink font-bold ${on ? 'bg-band-ink text-band' : 'text-band-ink hover:bg-band-ink hover:text-band'}`;

    return (
        <div data-page="home" data-look="page" data-tone="violet" className={`relative w-full grow bg-surface-page text-fg ${READ}`}>
            <section aria-label={title} className="cp-band bg-band text-band-ink">
                <div className={`${COLUMN} pt-5 lg:pt-7 pb-8 lg:pb-9`}>
                    <Link href={own ? '/profile' : `/u/${player.slug}`} prefetch={false} className={crumb}>{own ? 'My profile' : `${player.name}’s profile`}</Link>
                    <div className="mt-2 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
                        <div className="min-w-0">
                            <h1 aria-live="polite" className={`${h1} text-[46px] lg:text-[76px]`}>{title}</h1>
                            <p className="mt-3 text-[21px] leading-[1.4]">{statsLine(stats)}</p>
                        </div>
                        <ShareImageButton
                            draw={() => renderPlayerCard({ player, stats, span, handhelds: byId })}
                            drawKey={`${span}-${stats.games.length}-${byId.size}-${player.is_public}-${best.map((g) => g.id + g.rating).join()}`}
                            filename={`${player.slug}-${span}.png`}
                            title="Share these stats"
                            shareTitle={`${player.name}, ${spanTitle(span)}`}
                            shareText={`${statsLine(stats)}${span === 'all' ? '' : ` in ${span}`}.`}
                            alt={playerCardAlt(player.name, span, stats)}
                            link={player.is_public ? `/u/${player.slug}/${span}` : null}
                            note={player.is_public ? undefined : 'Your profile is private, so you can share the picture but not a link. Make it public to share a link too.'}
                            disabled={!ready}
                            className={button.main}
                        />
                    </div>

                    {spans.length > 1 && (
                        <div role="group" aria-label="Year" className="mt-7 flex flex-wrap gap-2">
                            {spans.map((s) => (own
                                ? <button key={s} type="button" aria-pressed={s === span} onClick={() => pick(s)} className={tab(s === span)}>{s === 'all' ? 'All years' : s}</button>
                                : <Link key={s} href={`/u/${player.slug}/${s}`} prefetch={false} aria-current={s === span ? 'page' : undefined} className={tab(s === span)}>{s === 'all' ? 'All years' : s}</Link>))}
                        </div>
                    )}

                    <ol aria-label={span === 'all' ? 'Games per year' : 'Games per month'} className="mt-9 grid gap-1 lg:gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.max(stats.columns.length, 6)}, minmax(0, 1fr))` }}>
                        {stats.columns.map((c) => (
                            <li key={c.key} aria-label={`${c.label}: ${plural(c.n, 'game')}`} className="flex flex-col justify-end text-center">
                                <span aria-hidden="true" className="text-[17px] leading-[1.3] font-bold tabular-nums">{c.n || ''}</span>
                                <span aria-hidden="true" className="flex flex-col">{Array.from({ length: c.n }, (_, i) => <span key={i} className="block bg-buy" style={{ height: unit - gap, marginBottom: gap }} />)}</span>
                                <span aria-hidden="true" className={`block h-1.5 ${c.n ? 'bg-band-ink' : 'bg-band-line'}`} />
                                <span aria-hidden="true" className={`mt-1.5 text-[17px] leading-[1.2] ${c.n ? '' : 'text-band-soft'}`}><span className="lg:hidden">{c.short}</span><span className="max-lg:hidden">{c.label}</span></span>
                            </li>
                        ))}
                    </ol>
                    {stats.noMonth > 0 && <p className="mt-4 text-[17px] text-band-soft">{plural(stats.noMonth, 'game has', 'games have')} no month, so {stats.noMonth === 1 ? 'it is' : 'they are'} not shown here.</p>}
                </div>
            </section>

            <div className={`${COLUMN} pt-10 lg:pt-12 pb-12 lg:pb-16`}>
                {best.length > 0 && (
                    <section aria-labelledby="best-title" className="mb-12 lg:mb-14">
                        <h2 id="best-title" className={`${h2} mb-5`}>{own ? 'My best rated' : 'Best rated'}</h2>
                        <ol className="border-b border-line">
                            {best.map((g) => (
                                <li key={g.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 py-3.5 border-t border-line leading-[1.35]">
                                    <span className="min-w-0 break-words"><span className="text-[21px] font-bold">{g.title}</span> <span className="text-fg-secondary">{g.system}</span></span>
                                    <Stars n={g.rating!} />
                                </li>
                            ))}
                        </ol>
                    </section>
                )}
                <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
                    <section aria-labelledby="on-title">
                        <h2 id="on-title" className={`${h2} mb-5`}>{own ? 'What I played on' : 'Played on'}</h2>
                        <ol className="border-b border-line">
                            {devices.map((d) => {
                                const h = (d.consoleId && byId.get(d.consoleId)) || null;
                                return (
                                    <li key={d.key} className="grid grid-cols-[88px_minmax(0,1fr)_auto] lg:grid-cols-[112px_minmax(0,1fr)_auto] items-center gap-x-4 lg:gap-x-5 py-3.5 border-t border-line">
                                        <span className="flex items-end justify-center h-[62px] lg:h-[72px] px-2 pb-1.5 bg-band text-band-ink [--tall:50px] lg:[--tall:60px]">{(ready || !d.consoleId) && <HandheldPhoto handheld={h} />}</span>
                                        <span className="min-w-0">
                                            <span className="block mb-2 font-bold leading-[1.3] break-words">{h ? <Link href={`/consoles/${h.slug}`} prefetch={false} className="underline underline-offset-4 decoration-1 hover:decoration-2">{h.name}</Link> : d.name}</span>
                                            <Bar n={d.n} most={stats.devices[0].n} />
                                        </span>
                                        <span className="min-w-[1.6em] text-right text-[28px] leading-none font-extrabold tabular-nums">{d.n}<span className="sr-only"> {d.n === 1 ? 'game' : 'games'}</span></span>
                                    </li>
                                );
                            })}
                        </ol>
                        <More n={stats.devices.length - devices.length} onClick={() => setAllDevices(true)} />
                    </section>
                    <section aria-labelledby="for-title">
                        <h2 id="for-title" className={`${h2} mb-5`}>Made for</h2>
                        <ol className="flex flex-col gap-4">
                            {systems.map((s) => (
                                <li key={s.name}>
                                    <span className="flex justify-between gap-4 mb-1.5 leading-[1.3]"><span className="min-w-0 break-words">{s.name}</span><span className="font-bold tabular-nums">{s.n}<span className="sr-only"> {s.n === 1 ? 'game' : 'games'}</span></span></span>
                                    <Bar n={s.n} most={stats.systems[0].n} />
                                </li>
                            ))}
                        </ol>
                        <More n={stats.systems.length - systems.length} onClick={() => setAllSystems(true)} />
                    </section>
                </div>
                <section aria-labelledby="list-title" className="mt-14">
                    <h2 id="list-title" className={`${h2} mb-5`}>{span === 'all' ? 'Every game' : `Beaten in ${span}`}</h2>
                    <Games games={stats.games} handhelds={byId} times={times} />
                </section>
                {after}
            </div>
        </div>
    );
}
