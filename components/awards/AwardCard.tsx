'use client';

import { useEffect, useState } from 'react';
import { ArrowUpRight, Crown } from 'lucide-react';
import Link from '../ui/HoverPrefetchLink';
import type { Award, Entry } from '../../lib/awards/editions';

/** Fired by the "Reveal all" button of a section; each card in that section opens. */
export const REVEAL_ALL = 'awards:reveal-all';

const byName = (a: Entry, b: Entry) => `${a.brand ?? ''} ${a.name}`.localeCompare(`${b.brand ?? ''} ${b.name}`);

function EntryRow({ entry, winner, revealed }: { entry: Entry; winner: boolean; revealed: boolean }) {
    const won = winner && revealed;
    const label = (
        <>
            <span className="flex items-center gap-3 min-w-0">
                {won && <Crown aria-hidden className="w-5 h-5 shrink-0 text-page" strokeWidth={2} />}
                <span className="min-w-0">
                    <span className={`block truncate ${won ? 'font-bold text-page text-ds-heading' : 'text-fg text-ds-body-lg'}`}>
                        {entry.brand && <span className={won ? '' : 'text-fg-secondary'}>{entry.brand} </span>}
                        {entry.name}
                    </span>
                    {entry.note && <span className="block font-mono text-ds-caption text-fg-muted">{entry.note}</span>}
                </span>
            </span>
            {entry.slug && <ArrowUpRight aria-hidden className={`w-4 h-4 shrink-0 ${won ? 'text-page' : 'text-fg-muted'}`} />}
        </>
    );
    const cls = `flex items-center justify-between gap-4 py-3 border-t border-line first:border-t-0 ${won ? 'motion-safe:animate-[awards-rise_0.5s_ease-out_both]' : ''}`;
    return (
        <li>
            {entry.slug ? (
                <Link href={`/consoles/${entry.slug}`} className={`${cls} hover:text-page`}>
                    {label}
                    {won && <span className="sr-only">(winner)</span>}
                </Link>
            ) : (
                <div className={cls}>{label}</div>
            )}
        </li>
    );
}

/**
 * One award: its number and name, then the nominees in alphabetical order (so the list gives
 * nothing away). "Reveal the winner" crowns the winner. Awards with no nominees stay sealed until then.
 */
export function AwardCard({ award, index, total, group }: { award: Award; index: number; total: number; group: string }) {
    const [revealed, setRevealed] = useState(false);

    useEffect(() => {
        const open = (ev: Event) => {
            if ((ev as CustomEvent<string>).detail === group) setRevealed(true);
        };
        window.addEventListener(REVEAL_ALL, open);
        return () => window.removeEventListener(REVEAL_ALL, open);
    }, [group]);

    const sealed = award.nominees.length === 0;
    const entries = sealed ? award.winners : [...award.winners, ...award.nominees].sort(byName);
    const winnerKeys = new Set(award.winners.map((w) => `${w.brand ?? ''}${w.name}`));

    return (
        <article className="-ml-px -mt-px flex flex-col bg-surface-card border border-line p-5 md:p-7">
            <p className="m-0 font-mono text-ds-caption text-fg-muted">
                {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </p>
            <h3 className="m-0 mt-3 font-pixel text-[15px] md:text-[17px] leading-[1.5] text-page">{award.name}</h3>
            {award.subtitle && <p className="m-0 mt-1 font-mono text-ds-label text-fg-secondary">{award.subtitle}</p>}

            <div className="flex-1 mt-5">
                {sealed && !revealed ? (
                    <div className="grid place-items-center h-full min-h-[96px] border border-dashed border-line-strong font-mono text-ds-label text-fg-muted">
                        Sealed until the reveal
                    </div>
                ) : (
                    <ul className="m-0 p-0 list-none">
                        {entries.map((en) => (
                            <EntryRow key={`${en.brand}${en.name}`} entry={en} winner={winnerKeys.has(`${en.brand ?? ''}${en.name}`)} revealed={revealed} />
                        ))}
                    </ul>
                )}
            </div>

            <div className="mt-5 h-9">
                {!revealed && (
                    <button
                        type="button"
                        onClick={() => setRevealed(true)}
                        className="h-9 px-3 border border-fg-muted font-mono text-ds-label text-fg hover:bg-fg hover:text-surface-page"
                    >
                        {award.winners.length > 1 ? 'Reveal the winners' : 'Reveal the winner'}
                    </button>
                )}
            </div>
        </article>
    );
}

/** Opens every card in one section. */
export function RevealAll({ group }: { group: string }) {
    return (
        <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent(REVEAL_ALL, { detail: group }))}
            className="h-9 px-3 border border-fg-muted font-mono text-ds-label text-fg hover:bg-fg hover:text-surface-page"
        >
            Reveal all
        </button>
    );
}
