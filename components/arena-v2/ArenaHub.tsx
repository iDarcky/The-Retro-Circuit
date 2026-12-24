'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from '../ui/HoverPrefetchLink';
import { CURTAIN_KEY } from './VsCurtain';
import { pairKey } from '../../lib/arena/indexable';
import DevicePicker, { PickPicture, type PickerConsole } from './DevicePicker';
import PairList from './PairList';
import VsBadge from './VsBadge';
import './vs.css';
import { Look, Section } from '../look/Look';
import { button, COLUMN, h1, whole } from '../look/styles';
import { logEvent, setVia } from '../../lib/analytics/events';
import { rememberOrder } from '../../lib/arena/pick-order';

/* /arena with nothing (or one side) picked. Arcade split (chosen 2026-11-30): two halves in full
 * colour, player 1 blue and player 2 red, cut by a diagonal seam with the VS badge on it; stacked
 * on phones. Fight slams the halves together, throws pixel sparks, stamps the badge and floods the
 * screen in the two colours before the comparison opens. */

const SPARKS = Array.from({ length: 14 }, (_, i) => {
    const ang = (Math.PI * 2 * i) / 14, r = 70 + (i % 4) * 28;
    return { dx: `${Math.round(Math.cos(ang) * r)}px`, dy: `${Math.round(Math.sin(ang) * r)}px`, c: i % 3 ? '#17131f' : i % 2 ? '#7198dd' : '#dd827a' };
});

function Slot({ n, value, others, onPick, onClear, suggested = [] }: {
    n: 'a' | 'b';
    value: PickerConsole | null;
    others: PickerConsole[];
    /** Quick picks shown above the search box (rivals of the console already chosen). */
    suggested?: PickerConsole[];
    onPick: (c: PickerConsole) => void;
    onClear: () => void;
}) {
    const a = n === 'a';
    return (
        <div data-side={n} className={`vs-slot-${n} relative min-w-0 row-start-1 col-start-1 text-band-ink ${a ? '' : '!row-start-2 md:!row-start-1 md:col-start-2'}`}>
            <span aria-hidden="true" className={`vs-half vs-half-${n}`} />
            <div className={`relative flex flex-col h-full px-5 lg:px-10 w-full md:max-w-[560px] md:min-h-[470px] lg:min-h-[520px] md:pt-[168px] lg:pt-[200px] md:pb-10 lg:pb-12 ${
                a ? 'pt-7 pb-9 md:ml-auto md:!pr-[72px] lg:!pr-[104px]' : 'pt-10 pb-8 md:mr-auto md:!pl-[72px] lg:!pl-[104px]'
            }`}>
                <div className="flex items-center justify-between gap-3">
                    <span className="font-pixel text-[20px] lg:text-[24px] leading-none"><span className="sr-only">Player </span><span aria-hidden="true">P</span>{a ? 1 : 2}</span>
                    <span className="text-[17px] text-band-soft">{value ? 'Ready' : 'Waiting'}</span>
                </div>
                {value ? (
                    <div className="grow flex md:flex-col items-center md:items-stretch gap-5 pt-3 md:pt-0">
                        <span className="md:grow flex items-center justify-center w-[42%] md:w-auto h-[116px] md:h-[190px] lg:h-[220px] shrink-0 md:my-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            {value.image && <img src={value.image} alt="" className="max-h-full max-w-full object-contain" />}
                        </span>
                        <span className="min-w-0">
                            <span className="block text-[24px] lg:text-[30px] leading-[1.15] font-extrabold tracking-[-0.01em]">{whole(value.label)}</span>
                            <button type="button" onClick={onClear} className="inline-flex items-center min-h-[44px] text-[18px] font-bold underline underline-offset-4 decoration-1 hover:decoration-2">
                                Change<span className="sr-only"> player {a ? 1 : 2}</span>
                            </button>
                        </span>
                    </div>
                ) : (
                    <div className="grow flex flex-col justify-center pt-4 md:pt-0">
                        {suggested.length > 0 ? (
                            <div className="mb-5 md:mt-5">
                                <p className="mb-2 text-[18px] font-bold">Good matches</p>
                                <ul className="flex flex-col gap-2">
                                    {suggested.map((c) => (
                                        <li key={c.slug}>
                                            <button type="button" onClick={() => onPick(c)}
                                                className="w-full flex items-center gap-3 pr-4 border-2 border-band-line hover:border-band-ink text-left text-[18px] leading-[1.25] font-semibold transition-colors">
                                                <PickPicture image={c.image} />
                                                <span className="py-2.5 min-w-0">{whole(c.label)}</span>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ) : (
                            <span aria-hidden="true" className="hidden md:flex grow items-center justify-center font-pixel text-[110px] lg:text-[130px] leading-none text-band-line select-none">?</span>
                        )}
                        <DevicePicker consoles={others} onPick={onPick} onBand label={a ? 'Pick the first handheld' : 'Pick the second handheld'} />
                    </div>
                )}
            </div>
        </div>
    );
}

export default function ArenaHub({ consoles, popular, first = null, suggested = [] }: {
    consoles: PickerConsole[];
    popular: { href: string; a: string; b: string }[];
    /** Set when the visitor arrives from a console page's "Compare in VS Mode". */
    first?: PickerConsole | null;
    /** Rivals for `first`, offered as one-tap picks in the empty second slot. */
    suggested?: PickerConsole[];
}) {
    const [one, setOne] = useState<PickerConsole | null>(first);
    const [two, setTwo] = useState<PickerConsole | null>(null);
    const [fight, setFight] = useState(false);
    const [sparks, setSparks] = useState(false);
    const [wipe, setWipe] = useState(false);
    // The visitor can switch the Fight animation off; the choice is remembered on this device.
    const [anim, setAnim] = useState(true);
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- saved choice is browser-only, read after mount
        try { if (localStorage.getItem('vs-anim') === 'off') setAnim(false); } catch {}
    }, []);
    const toggleAnim = (on: boolean) => {
        setAnim(on);
        try { localStorage.setItem('vs-anim', on ? 'on' : 'off'); } catch {}
    };
    const router = useRouter();
    const href = one && two ? `/arena/${pairKey(one.slug, two.slug)}` : null;
    /* The halves slam together and the colours fill the screen; the comparison page then
     * opens them back out (VsCurtain). Reduced motion, or the toggle off, goes straight there. */
    const go = (e: React.MouseEvent) => {
        // Which two consoles people put against each other (owner, 2026-12-06).
        if (one && two && !fight) { logEvent('vs_pick', { a: one.slug, b: two.slug, from: 'hub' }); setVia('vs'); rememberOrder(one.slug, two.slug); }
        if (!href || !anim || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        e.preventDefault();
        if (fight) return;
        setFight(true);
        router.prefetch(href);
        setTimeout(() => setSparks(true), 440);
        setTimeout(() => setWipe(true), 700);
        setTimeout(() => {
            try { sessionStorage.setItem(CURTAIN_KEY, '1'); } catch {}
            router.push(href);
        }, 1000);
    };

    return (
        <Look page="vs" tone="blue" className="pb-10 lg:pb-16">
            <div className="cp-band relative">
                {/* Phones: the title is the top of the blue half. Wider: it runs over both halves. */}
                <div data-side="a" className="relative z-10 bg-band md:bg-transparent text-band-ink md:absolute md:inset-x-0 md:top-0 md:pointer-events-none">
                    <header className={`${COLUMN} pt-7 md:pt-10 lg:pt-12 md:grid md:grid-cols-2 md:items-end`}>
                        <h1 className={`${h1} text-[44px] lg:text-[76px]`}>VS Mode</h1>
                        <p className="mt-3 md:mt-0 md:pb-1 lg:pb-3 md:pl-14 lg:pl-16 text-[19px] lg:text-[21px] leading-[1.45]">
                            Pick any two of {consoles.length} handhelds and see where each one wins.
                        </p>
                    </header>
                </div>
                <div className={fight ? 'vs-fight' : ''}>
                    <div className="vs-row relative grid grid-cols-1 md:grid-cols-2 items-stretch">
                        <Slot n="a" value={one} others={consoles.filter((c) => c.slug !== two?.slug)} onPick={setOne} onClear={() => setOne(null)} />
                        <Slot n="b" value={two} others={consoles.filter((c) => c.slug !== one?.slug)} onPick={setTwo} onClear={() => setTwo(null)}
                            suggested={one && one.slug === first?.slug ? suggested.filter((c) => c.slug !== one.slug) : []} />
                        {/* On the seam: under player 1 on phones, between the two from `md`. */}
                        <span aria-hidden="true" className="pointer-events-none relative z-40 row-start-1 col-start-1 md:col-end-3 self-end justify-self-center translate-y-1/2 md:self-center md:translate-y-10">
                            <VsBadge className={`vs-badge ${wipe ? 'invisible' : ''}`} />
                            {sparks && SPARKS.map((p, i) => (
                                <span key={i} className="vs-spark absolute left-1/2 top-1/2 h-2.5 w-2.5" style={{ background: p.c, ['--dx' as string]: p.dx, ['--dy' as string]: p.dy } as React.CSSProperties} />
                            ))}
                        </span>
                    </div>
                </div>
            </div>
            {wipe && (
                <div aria-hidden="true" className="fixed inset-0 z-[100] grid grid-rows-2 md:grid-rows-1 md:grid-cols-2 pointer-events-none">
                    <span data-side="a" className="vs-wipe-a block bg-band origin-top md:origin-left" />
                    <span data-side="b" className="vs-wipe-b block bg-band origin-bottom md:origin-right" />
                    {/* The badge rides on top of the flood, so it never disappears under the colours;
                        the comparison page's curtain opens around the same badge. */}
                    <VsBadge className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />
                </div>
            )}

            <div className={`${COLUMN} pt-6 lg:pt-8`}>
                {href ? (
                    <Link href={href} onClick={go} className={`${button.main} w-full min-h-[76px] flex-wrap gap-x-5 gap-y-1`}>
                        <span className="font-pixel text-[20px] lg:text-[24px] leading-none font-normal">Fight</span>
                        <span>{whole(one!.label)} vs {whole(two!.label)}</span>
                    </Link>
                ) : (
                    <p className="flex items-center justify-center min-h-[76px] px-5 border-2 border-line text-center text-[19px] text-fg-secondary">{one || two ? 'Pick one more to start' : 'Pick two to compare'}</p>
                )}
                <label className="mt-2 ml-auto w-fit flex items-center gap-3 min-h-[44px] text-[17px] text-fg-secondary cursor-pointer select-none">
                    <input type="checkbox" checked={anim} onChange={(e) => toggleAnim(e.target.checked)} className="accent-[#8b5cf6] w-5 h-5" />
                    Fight animation
                </label>
            </div>

            {popular.length > 0 && (
                <Section id="popular" title="Popular comparisons">
                    <PairList pairs={popular} consoles={consoles} />
                </Section>
            )}
        </Look>
    );
}
