'use client';

import { useState } from 'react';
import Link from '../ui/HoverPrefetchLink';
import { Trophy } from '../awards/Trophy';
import { finishedLabel, type Handheld, type PlayerGame } from '../../lib/players/types';
import { timeLabel } from '../../lib/players/stats';
import HandheldPhoto from './HandheldPhoto';
import { PickStars, Stars } from './Stars';

function Achievements({ game }: { game: PlayerGame }) {
    const total = game.achievements_total ?? 0, got = game.achievements_got ?? 0;
    if (!total) return <span className="text-fg-secondary">Added by hand</span>;
    const all = got === total;
    return (
        <span className="w-full flex items-center gap-3">
            {all && <Trophy finish="gold" className="w-[26px] h-auto shrink-0" />}
            <span className="grow min-w-0">
                <span className="block font-semibold">{all ? `Mastered, all ${total}` : `${got} of ${total} achievements`}</span>
                <span aria-hidden="true" className="block h-2 mt-1.5 bg-track"><span className={`block h-2 ${all ? 'bg-[#facc15]' : 'bg-status-success'}`} style={{ width: `${Math.round((100 * got) / total)}%` }} /></span>
            </span>
        </span>
    );
}

/** Taking a game off asks once, in place. */
function Remove({ title, onRemove }: { title: string; onRemove: () => Promise<void> }) {
    const [asking, setAsking] = useState(false);
    const [busy, setBusy] = useState(false);
    const link = 'inline-flex items-center min-h-[44px] text-fg-secondary underline underline-offset-4 decoration-1 hover:text-fg';
    if (!asking) return <button type="button" onClick={() => setAsking(true)} aria-label={`Remove ${title}`} className={link}>Remove</button>;
    return (
        <span className="flex flex-wrap items-center gap-x-5">
            <button type="button" autoFocus disabled={busy} onClick={async () => { setBusy(true); await onRemove(); setBusy(false); setAsking(false); }} className={`${link} !text-status-error font-bold`}>{busy ? 'Removing…' : 'Yes, remove it'}</button>
            <button type="button" disabled={busy} onClick={() => setAsking(false)} className={link}>Keep it</button>
        </span>
    );
}

/** The player's own stars change at once and are saved behind it. */
function Rate({ game, onRate }: { game: PlayerGame; onRate: (g: PlayerGame, n: number | null) => Promise<void> }) {
    const [now, setNow] = useState<{ n: number | null } | null>(null);
    return <PickStars label={`Stars for ${game.title}`} value={now ? now.n : game.rating} onChange={async (n) => { setNow({ n }); await onRate(game, n); setNow(null); }} />;
}

/** `times`: which time it was, for the games beaten more than once. */
export default function Games({ games, handhelds, times, onRemove, onRate }: {
    games: PlayerGame[];
    handhelds: Map<string, Handheld>;
    times: Map<string, number>;
    onRemove?: (g: PlayerGame) => Promise<void>;
    onRate?: (g: PlayerGame, n: number | null) => Promise<void>;
}) {
    return (
        <ul className="border-b border-line">
            {games.map((g) => {
                const h = (g.console_id && handhelds.get(g.console_id)) || null;
                return (
                    <li key={g.id} className="grid grid-cols-[88px_minmax(0,1fr)] lg:grid-cols-[104px_minmax(0,1fr)_110px_230px] gap-x-3.5 lg:gap-x-6 gap-y-1 items-start lg:items-center py-4 border-t border-line leading-[1.35]">
                        <span className="row-span-3 lg:row-span-1 flex items-end justify-center h-[62px] px-2 pb-1.5 bg-band text-band-ink [--tall:50px]"><HandheldPhoto handheld={h} /></span>
                        <span className="min-w-0">
                            <span className="block text-[21px] font-bold break-words">{g.title}</span>
                            <span className="block text-fg-secondary">{g.system} on {h ? <Link href={`/consoles/${h.slug}`} className="text-fg underline underline-offset-4 decoration-1 hover:decoration-2">{h.name}</Link> : g.device_name}</span>
                            {onRate ? <Rate game={g} onRate={onRate} /> : g.rating ? <span className="mt-1.5 flex"><Stars n={g.rating} /></span> : null}
                        </span>
                        <span className="max-lg:col-start-2 text-fg-secondary">{finishedLabel(g)}{times.has(g.id) && <span className="lg:block"><span className="lg:hidden">, </span>{timeLabel(times.get(g.id)!)}</span>}</span>
                        <span className="max-lg:col-start-2 min-w-0 flex flex-wrap items-center gap-x-5">
                            <Achievements game={g} />
                            {onRemove && <Remove title={g.title} onRemove={() => onRemove(g)} />}
                        </span>
                    </li>
                );
            })}
        </ul>
    );
}
