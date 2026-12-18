'use client';

import { useState } from 'react';
import Link from '../ui/HoverPrefetchLink';
import type { Award } from '../../lib/awards/editions';
import { Trophy } from './Trophy';

/**
 * The finale: the Golden D-Pad nominees, then one button that names the handheld of the year.
 * It sits after every other award on purpose, so the page builds up to it.
 */
export function GoldenReveal({ award }: { award: Award }) {
    const [revealed, setRevealed] = useState(false);
    const winner = award.winners[0];
    const all = [...award.winners, ...award.nominees].sort((a, b) => `${a.brand} ${a.name}`.localeCompare(`${b.brand} ${b.name}`));

    return (
        <div className="md:col-span-12 grid justify-items-center text-center">
            <Trophy
                finish="gold"
                title="The Golden D-Pad trophy"
                className={`h-auto ${revealed ? 'w-40 md:w-56 motion-safe:animate-[awards-rise_0.7s_ease-out_both]' : 'w-24 md:w-32 opacity-60'}`}
            />
            <p className="m-0 mt-8 font-mono text-ds-label text-fg-secondary">{award.subtitle}</p>
            <h2 className="m-0 mt-2 font-pixel text-[clamp(18px,2.6vw,30px)] leading-[1.4] text-page">{award.name}</h2>

            {!revealed ? (
                <>
                    <p className="m-0 mt-8 text-ds-body-lg text-fg-secondary">The nominees are</p>
                    <ul className="m-0 mt-4 p-0 list-none grid gap-px bg-line border border-line w-full max-w-[560px]">
                        {all.map((n) => (
                            <li key={n.name} className="bg-surface-card px-5 py-4 text-ds-body-lg">
                                <span className="text-fg-secondary">{n.brand} </span>
                                {n.name}
                            </li>
                        ))}
                    </ul>
                    <p className="m-0 mt-10 text-[clamp(22px,3vw,36px)] font-bold tracking-[-0.02em]">And the Golden D-Pad goes to...</p>
                    <button
                        type="button"
                        onClick={() => setRevealed(true)}
                        className="mt-6 h-12 px-6 bg-violet-600 hover:bg-violet-500 text-white font-mono text-ds-label"
                    >
                        Open the envelope
                    </button>
                </>
            ) : (
                <div className="motion-safe:animate-[awards-rise_0.7s_ease-out_both]">
                    <p className="m-0 mt-8 text-ds-body-lg text-fg-secondary">{winner.brand}</p>
                    <p className="m-0 font-sans font-black tracking-[-0.05em] leading-[0.9] text-[clamp(52px,9vw,140px)]">{winner.name}</p>
                    {winner.slug && (
                        <Link
                            href={`/consoles/${winner.slug}`}
                            className="inline-block mt-8 h-10 leading-10 px-4 border border-fg-muted font-mono text-ds-label hover:bg-fg hover:text-surface-page"
                        >
                            See the {winner.brand} {winner.name}
                        </Link>
                    )}
                </div>
            )}
        </div>
    );
}
