'use client';

/* The Finder: Bit hosts eight quick questions, reacts to each answer and presents the match.
 * The coloured top of the page always holds what matters now: the start, the question, then the
 * handheld that fits best. Same URL parameters and server action as the original Finder, so links,
 * analytics and the matching logic are shared. */

import { Suspense, useCallback, useEffect, useMemo, useState, type MouseEvent, type ReactNode } from 'react';
import Link from '../ui/HoverPrefetchLink';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Check } from 'lucide-react';
import Bit from '../brand/Bit';
import { checkBudgetConflict } from '../../lib/finder/budget-conflict';
import { QUESTIONS } from '../../lib/finder/questions';
import { getFinderResults, type FinderResultConsole } from '../../app/finder/actions';
import { logEvent, setVia } from '../../lib/analytics/events';
import ShopButtons from '../shop/ShopButtons';
import { pairKey } from '../../lib/arena/indexable';
import * as LINES from './bit-lines';
import { rememberFinderResults, forgetFinderResults } from './FinderReturnBanner';
import ShareImageButton from '../share/ShareImageButton';
import Tile from '../look/Tile';
import { Band, Section } from '../look/Look';
import { button, COLUMN, h1, h2, h3, inlineLink, whole } from '../look/styles';
import { money } from '../../lib/utils/money';
import { renderFinderCard, type FinderCardData } from '../../lib/share/finder-card';

type Q = { id: string; question: string; subtitle?: string; multiSelect?: boolean; isOptional?: boolean; isBonus?: boolean; options: { id: string; label: string; description?: string }[] };
const QS = QUESTIONS as Q[];

/** Which URL parameter each step writes. */
const PARAM = ['profile', 'form_factor_pref', 'target_tier', 'budget_band', 'portability_pref', 'setup_answer', 'features', 'aesthetic_pref'];
/** Short name of each question, for the share image. */
const SHORT = ['Me', 'Shape', 'Games', 'Budget', 'Carry', 'Setup', 'Must-haves', 'Look'];

/* Six answer colours, one per letter (A to F; no question has more than six options).
 * The key you press, the progress block it fills, your answer chips and the share image
 * all use the colour of the answer you picked. Exported for the share image. */
export const ANSWER_COLORS = [
    { bg: 'bg-violet-500', hex: '#8b5cf6' },
    { bg: 'bg-cyan-400', hex: '#22d3ee' },
    { bg: 'bg-yellow-400', hex: '#facc15' },
    { bg: 'bg-emerald-400', hex: '#34d399' },
    { bg: 'bg-orange-400', hex: '#fb923c' },
    { bg: 'bg-pink-400', hex: '#f472b6' },
] as const;
const KEY_BG = ANSWER_COLORS.map((c) => c.bg);

/** Index of each picked option for a question, from its URL value ("hdmi,wifi" -> [0, 2]). */
function pickedIndexes(step: number, value: string | null | undefined): number[] {
    if (!value) return [];
    return value.split(',').map((id) => QS[step].options.findIndex((o) => o.id === id)).filter((i) => i >= 0);
}

/* ---------- Bit with a speech bubble ---------- */

/** Bit stands on the bottom edge of the band and talks. The bubble is to the right on phones and
 *  above on wider screens; with `beside` it is always to the right. */
function Host({ says, sub, mood = 'idle', beside = false }: { says: string; sub?: string | null; mood?: 'idle' | 'happy' | 'worried'; beside?: boolean }) {
    const paper = mood === 'worried' ? 'bg-[#ffc46b]' : 'bg-white';
    return (
        <div className={`flex items-end gap-5 ${beside ? 'lg:gap-7' : 'lg:flex-col lg:gap-6 lg:w-[330px]'}`} aria-live="polite">
            <div className={`shrink-0 -mb-1 ${beside ? '' : 'lg:order-2 lg:mr-6'}`}>
                <span className="block lg:hidden"><Bit size={84} /></span>
                <span className="hidden lg:block"><Bit size={beside ? 130 : 170} /></span>
            </div>
            <div key={says} className={`relative mb-6 ${beside ? 'lg:mb-9' : 'lg:mb-0 lg:w-full'} px-4 lg:px-5 py-3 lg:py-4 text-[#17131f] ${paper} motion-safe:animate-[floatIn_350ms_ease-out_both]`}>
                <p className="text-[18px] lg:text-[21px] leading-[1.35] font-bold">{says}</p>
                {sub && <p className="mt-1 text-[17px] lg:text-[18px] leading-[1.4]">{sub}</p>}
                {/* Stepped tail: points left at Bit on phones, down on wider screens. */}
                <span aria-hidden="true" className={`absolute w-2.5 h-2.5 -left-2.5 bottom-5 ${beside ? '' : 'lg:left-auto lg:right-24 lg:-bottom-2.5'} ${paper}`} />
                <span aria-hidden="true" className={`absolute w-2.5 h-2.5 -left-5 bottom-2.5 ${beside ? '' : 'lg:left-auto lg:right-[86px] lg:-bottom-5'} ${paper}`} />
            </div>
        </div>
    );
}

/** The band while you answer: a line of controls, the title, and Bit. */
function StepBand({ line, title, text, children, host }: { line?: ReactNode; title: string; text?: string | null; children?: ReactNode; host: ReactNode }) {
    return (
        <header className="cp-band bg-band text-band-ink">
            <div className={`${COLUMN} pt-3 lg:pt-7`}>
                {line}
                <div className="mt-4 lg:mt-9 flex flex-col lg:flex-row lg:justify-between lg:items-end gap-4 lg:gap-16">
                    <div key={title} className="min-w-0 lg:grow lg:self-start lg:pb-12 motion-safe:animate-[floatIn_400ms_ease-out_both]">
                        <h1 className={`${h1} !leading-[1.08] text-[31px] md:text-[40px] lg:text-[54px]`}>{title}</h1>
                        {text && <p className="hidden sm:block mt-4 max-w-[52ch] text-[19px] lg:text-[21px] leading-[1.5]">{text}</p>}
                        {children}
                    </div>
                    {host}
                </div>
            </div>
        </header>
    );
}

/* ---------- Progress: eight blocks in the answer colours ---------- */

function Progress({ step, params }: { step: number; params: URLSearchParams }) {
    return (
        <div className="grow flex items-center gap-4">
            <span className="flex flex-1 gap-1 lg:gap-1.5" aria-hidden="true">
                {QS.map((_, i) => {
                    // An answered question fills in the colour of the answer; several
                    // must-haves split the block into their colours.
                    const picked = i === step ? [] : pickedIndexes(i, params.get(PARAM[i]));
                    return (
                        <span key={i} className={`h-5 flex-1 flex border-2 border-band-ink ${i === step ? 'bg-band-ink' : ''}`}>
                            {picked.map((k) => <span key={k} className={`h-full flex-1 ${KEY_BG[k]} motion-safe:animate-[floatIn_300ms_ease-out_both]`} />)}
                        </span>
                    );
                })}
            </span>
            <span className="shrink-0 text-[17px]">{Math.min(step + 1, QS.length)} of {QS.length}</span>
        </div>
    );
}

/* ---------- One question ---------- */

/** The key you press for an answer: A to F, each in its own colour. */
const Key = ({ i, checked = false }: { i: number; checked?: boolean }) => (
    <span className={`shrink-0 w-10 h-10 flex items-center justify-center font-pixel text-[18px] leading-none text-black ${KEY_BG[i]} motion-safe:transition-transform group-active:translate-y-0.5`}>
        {checked ? <Check size={24} strokeWidth={3} /> : String.fromCharCode(65 + i)}
    </span>
);
const answerBox = 'group h-full w-full text-left flex items-center gap-4 border-2 px-3.5 lg:px-5 py-3 lg:py-4 transition-colors';

function Question({ step, onAnswer, initial }: { step: number; onAnswer: (ids: string[]) => void; initial: string[] }) {
    const q = QS[step];
    const [picked, setPicked] = useState<string[]>(initial);
    // A new question starts from its saved answer (set while rendering, not in an effect).
    const [seenStep, setSeenStep] = useState(step);
    if (step !== seenStep) { setSeenStep(step); setPicked(initial); }

    const choose = useCallback((id: string) => {
        if (!q.multiSelect) {
            setPicked([id]);
            setTimeout(() => onAnswer([id]), 180); // let the press show before moving on
            return;
        }
        setPicked((cur) => {
            if (id === 'none') return cur.includes('none') ? [] : ['none'];
            const rest = cur.filter((x) => x !== 'none');
            return rest.includes(id) ? rest.filter((x) => x !== id) : [...rest, id];
        });
    }, [q, onAnswer]);

    // Keyboard: 1-9 or A-I picks an option, Enter continues a multi-select.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement)?.tagName === 'INPUT') return;
            const k = e.key.toLowerCase();
            const n = /^[1-9]$/.test(k) ? Number(k) - 1 : /^[a-i]$/.test(k) ? k.charCodeAt(0) - 97 : -1;
            if (n >= 0 && n < q.options.length) { e.preventDefault(); choose(q.options[n].id); }
            if (k === 'enter' && q.multiSelect) { e.preventDefault(); onAnswer(picked.length ? picked : ['none']); }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [q, choose, picked, onAnswer]);

    return (
        <div key={step} className={`${COLUMN} pt-6 lg:pt-10 motion-safe:animate-[floatIn_400ms_ease-out_both]`}>
            <div className="grid gap-2.5 lg:gap-3.5 sm:grid-cols-2">
                {q.options.map((o, i) => {
                    const on = picked.includes(o.id);
                    return (
                        <button
                            key={o.id}
                            type="button"
                            onClick={() => choose(o.id)}
                            aria-pressed={on}
                            className={`${answerBox} ${on ? 'border-link bg-surface-raised' : 'border-line bg-surface-card hover:border-fg-secondary'}`}
                        >
                            <Key i={i} checked={on && q.multiSelect} />
                            <span className="min-w-0 leading-[1.3]">
                                <span className="block text-[19px] lg:text-[21px] font-bold">{whole(o.label)}</span>
                                {o.description && <span className="block mt-0.5 text-[17px] lg:text-[18px] text-fg-secondary">{whole(o.description.charAt(0).toUpperCase() + o.description.slice(1))}</span>}
                            </span>
                        </button>
                    );
                })}
            </div>
            {q.multiSelect && (
                <button type="button" onClick={() => onAnswer(picked.length ? picked : ['none'])} className={`${button.main} mt-6 w-full sm:w-auto`}>
                    {picked.length && !picked.includes('none') ? `Continue with ${picked.length} must-have${picked.length > 1 ? 's' : ''}` : 'Continue'}
                </button>
            )}
            <p className="mt-6 hidden lg:block text-[17px] text-fg-secondary">Tip: press A to {String.fromCharCode(64 + q.options.length)} to answer{q.multiSelect ? ', Enter to continue' : ''}.</p>
        </div>
    );
}

/* ---------- Results ---------- */

const sentence = (t: string) => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
const quietLink = 'inline-flex items-center min-h-[44px] font-semibold text-link hover:text-fg hover:underline underline-offset-4';

/* Alternatives name their shops as small links; the winner gets equal buttons. */
function ShopLinks({ r, className }: { r: FinderResultConsole; className: string }) {
    return (
        <>
            {(r.shops ?? []).map((s) => (
                <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer sponsored" data-placement="finder_alternative" data-product={r.name} data-price={r.price ?? undefined} className={className}>
                    {s.confidence === 'direct' ? s.vendor : `Search ${s.vendor}`}
                </a>
            ))}
        </>
    );
}

function answerLabel(step: number, value: string | null): string | null {
    if (!value) return null;
    const ids = value.split(',');
    const labels = ids.map((id) => QS[step].options.find((o) => o.id === id)?.label).filter(Boolean) as string[];
    return labels.join(', ') || null;
}

function Results({ params, base, onRestart, editHref }: { params: URLSearchParams; base: string; onRestart: () => void; editHref: (step: number) => string }) {
    const [results, setResults] = useState<FinderResultConsole[] | null>(null);
    const key = params.toString();
    // New answers: drop the old list at once so the loading state shows.
    const [seenKey, setSeenKey] = useState(key);
    if (key !== seenKey) { setSeenKey(key); setResults(null); }
    useEffect(() => {
        let live = true;
        const p: Record<string, string> = {};
        params.forEach((v, k) => { p[k] = v; });
        getFinderResults(p).then((r) => {
            if (!live) return;
            setResults(r);
            setVia('finder');
            logEvent('finder_results', { answers: p, top: r.slice(0, 3).map((x) => x.slug), count: r.length });
        }).catch(() => { if (live) setResults([]); });
        return () => { live = false; };
    }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

    const gift = params.get('tone_mode') === 'gift';
    // Leaving for full specs or a comparison: remember the way back (FinderReturnBanner).
    const remember = () => rememberFinderResults(`${base}?${key}`);

    // Which result people act on: full specs, buy, or compare (one listener for every link).
    const onPick = (e: MouseEvent<HTMLDivElement>) => {
        const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
        if (!a || !results) return;
        const href = a.getAttribute('href') ?? '';
        const action = a.getAttribute('data-placement') ? 'buy' : href.startsWith('/arena/') ? 'vs' : href.startsWith('/consoles/') ? 'page' : null;
        if (!action) return;
        const product = a.getAttribute('data-product');
        const hit = action === 'buy' ? results.find((r) => r.name === product)
            : action === 'page' ? results.find((r) => href === `/consoles/${r.slug}`)
            : results.find((r, i) => i > 0 && href.includes(r.slug));
        const rank = hit ? results.indexOf(hit) + 1 : null;
        logEvent('finder_pick', { action, slug: hit?.slug ?? null, rank });
    };

    if (results === null) {
        return (
            <>
                <StepBand title={gift ? 'Finding a gift' : 'Finding your handheld'} host={<Host says={LINES.LOADING} />} />
                <div className={`${COLUMN} pt-8 lg:pt-12 grid gap-4 md:grid-cols-2`} aria-hidden="true">
                    {[0, 1].map((i) => <div key={i} className="h-40 bg-surface-card motion-safe:animate-pulse" style={{ animationDelay: `${i * 150}ms` }} />)}
                </div>
            </>
        );
    }

    if (results.length === 0) {
        return (
            <StepBand title="No match yet" host={<Host says={LINES.NONE} mood="worried" />}>
                <div className="mt-6 lg:mt-8 flex flex-wrap gap-3">
                    <Link href={editHref(6)} className={button.main}>Change must-haves</Link>
                    <button type="button" onClick={onRestart} className={button.bandLine}>Start over</button>
                </div>
            </StepBand>
        );
    }

    const winner = results.find((r) => r.is_winner) ?? results[0];
    const others = results.filter((r) => r.id !== winner.id);
    const shareData: FinderCardData = {
        gift,
        picks: [winner, ...others].map((r) => ({
            name: r.name, brand: r.manufacturer?.name, price: r.price, image: r.image_url,
            label: r.match_label ?? 'Also great', reason: r.match_reason,
        })),
        answers: PARAM.flatMap((p, i) => {
            const label = answerLabel(i, params.get(p));
            if (!label) return [];
            return [{ question: SHORT[i], answer: label.split(', ').map((l) => l.replace(/\s*\(like [^)]*\)/, '').replace(/^Must (have|support) /, '')).join(', '), colors: pickedIndexes(i, params.get(p)).map((k) => ANSWER_COLORS[k].hex) }];
        }),
    };
    const note = LINES.relaxedNote(winner._relaxed_features) ?? LINES.overBudgetNote(winner.price, params.get('budget_band'), others);

    const full = (r: FinderResultConsole) => (r.manufacturer?.name && !r.name.toLowerCase().startsWith(r.manufacturer.name.toLowerCase()) ? `${r.manufacturer.name} ${r.name}` : r.name);

    return (
        <div onClickCapture={onPick}>
            <header className="cp-band bg-band text-band-ink">
                <div className={`${COLUMN} pt-2.5 lg:pt-5`}>
                    <div className="flex items-center justify-between gap-4 min-h-[44px]">
                        <button type="button" onClick={onRestart} className="inline-flex items-center min-h-[44px] text-[17px] text-band-soft underline underline-offset-4 decoration-1 hover:text-band-ink hover:decoration-2">Start over</button>
                        <ShareImageButton
                            className="inline-flex items-center gap-2 min-h-[44px] font-semibold hover:underline underline-offset-4"
                            label="Share your results"
                            draw={() => renderFinderCard(shareData, 1)}
                            drawKey={key}
                            filename="my-handheld-matches.png"
                            title="Share your results"
                            shareTitle="My handheld matches"
                            shareText="Bit found my handheld. Find yours:"
                            alt="Your three handhelds and your answers"
                        />
                    </div>
                    <div className="mt-3 lg:mt-6 flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_42%] lg:gap-x-14">
                        <div className="lg:col-start-1 lg:row-start-1">
                            <p className="text-[19px] lg:text-[21px]">{gift ? 'Gift idea, ' : 'Your '}{(winner.match_label ?? 'Best match').toLowerCase()}</p>
                            <h1 className={`mt-1 ${h1} ${full(winner).length <= 18 ? 'text-[42px] lg:text-[64px]' : 'text-[35px] lg:text-[50px]'}`}>
                                <Link href={`/consoles/${winner.slug}`} onClick={remember} className="hover:underline underline-offset-4 decoration-2">{whole(full(winner))}</Link>
                            </h1>
                            {winner.price ? <p className="mt-4 text-[34px] lg:text-[40px] leading-none font-extrabold tracking-[-0.02em]">{money(winner.price)}</p> : null}
                            {winner.match_reason && <p className="mt-4 text-[19px] lg:text-[21px] leading-[1.5]">{winner.match_reason}</p>}
                        </div>
                        <div className="my-5 lg:my-0 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:self-center h-[180px] lg:h-[360px] relative motion-safe:animate-[floatIn_600ms_ease-out_both]">
                            {winner.image_url && (
                                <span className="absolute inset-0 motion-safe:animate-[spriteBob_1.6s_steps(2,jump-none)_infinite]">
                                    <Image src={winner.image_url} alt={winner.name} fill sizes="440px" className="object-contain" priority />
                                </span>
                            )}
                        </div>
                        <div className="lg:col-start-1 lg:row-start-2 lg:mt-8">
                            <Host beside says={gift ? LINES.FOUND_GIFT : LINES.FOUND} sub={note} mood={note ? 'worried' : 'happy'} />
                        </div>
                    </div>
                </div>
            </header>

            <div className={`${COLUMN} pt-6 lg:pt-9 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]`}>
                <ShopButtons shops={winner.shops ?? []} placement="finder_winner" product={winner.name} price={winner.price} tone="buy" size="lg" label="responsive" className="!gap-3" />
                <Link href={`/consoles/${winner.slug}`} onClick={remember} className={`${button.line} min-h-[56px] lg:px-12`}>Full specs</Link>
            </div>

            {others.length > 0 && (
                <Section id="others" title="Also a good fit">
                    <div className="grid gap-4 lg:gap-6 md:grid-cols-2">
                        {others.map((r, i) => (
                            <article key={r.id} className="border border-line flex flex-col motion-safe:animate-[floatIn_600ms_ease-out_both]" style={{ animationDelay: `${150 + i * 120}ms` }}>
                                <div className="flex">
                                    <Tile src={r.image_url} sizes="180px" pad="p-4" className="w-[132px] lg:w-[180px] shrink-0 min-h-[132px] lg:min-h-[150px]" />
                                    <div className="min-w-0 px-4 lg:px-6 py-3.5 lg:py-5 self-center">
                                        <p className="text-[17px] leading-[1.35] text-fg-secondary">{sentence(r.match_label ?? 'Also great')}</p>
                                        <h3 className={h3}>{whole(full(r))}</h3>
                                        {r.price ? <p className="mt-1 text-[20px]">{money(r.price)}</p> : null}
                                    </div>
                                </div>
                                <div className="grow flex flex-col px-4 lg:px-6 pt-4 pb-3 border-t border-line">
                                    {r.match_reason && <p>{r.match_reason}</p>}
                                    <div className="mt-auto pt-2 flex flex-wrap gap-x-6">
                                        <Link href={`/consoles/${r.slug}`} onClick={remember} className={quietLink}>Full specs</Link>
                                        <Link href={`/arena/${pairKey(winner.slug, r.slug)}`} onClick={remember} className={quietLink}>Compare with {whole(winner.name)}</Link>
                                        <ShopLinks r={r} className={quietLink} />
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                </Section>
            )}

            <Section id="answers" title="Your answers" aside={<button type="button" onClick={onRestart} className={`${inlineLink} min-h-[44px]`}>Start over</button>}>
                <ul className="grid sm:grid-cols-2 pl-px pt-px">
                    {PARAM.map((p, i) => {
                        const label = answerLabel(i, params.get(p));
                        if (!label) return null;
                        const colors = pickedIndexes(i, params.get(p));
                        return (
                            <li key={p} className="-ml-px -mt-px">
                                <Link href={editHref(i)} className="group h-full flex items-center gap-4 px-4 lg:px-5 py-3 border border-line hover:border-fg-secondary hover:relative transition-colors">
                                    <span aria-hidden="true" className="shrink-0 flex w-5 h-5">{colors.map((k) => <span key={k} className={`grow ${KEY_BG[k]}`} />)}</span>
                                    <span className="min-w-0 grow leading-[1.35]">
                                        <span className="block text-[17px] text-fg-secondary">{SHORT[i]}</span>
                                        <span className="block font-semibold">{whole(label)}</span>
                                    </span>
                                    <span className="shrink-0 text-[17px] text-link underline underline-offset-4 decoration-1 group-hover:text-fg">Change</span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </Section>
        </div>
    );
}

/* ---------- Start screen ----------
 * What /finder shows before the first question: one clear way in. The eight blocks are
 * the eight questions in the answer colours. Room is left below for more quizzes later. */

function Intro({ base, count }: { base: string; count: number | null }) {
    return (
        <>
            <Band
                title="The Finder"
                lead={`Answer a few questions, play a quiz, or just ask Bit. Every answer comes from the same catalogue of ${count ? `${count} ` : ''}handhelds.`}
                art={(
                    <div className="-mb-1.5 lg:mr-6">
                        <span className="block lg:hidden"><Bit size={150} /></span>
                        <span className="hidden lg:block"><Bit size={270} /></span>
                    </div>
                )}
            />
            <div className={`${COLUMN} pt-8 lg:pt-14`}>
                <Link href={`${base}?step=q1`} className="group flex flex-col lg:flex-row lg:items-center justify-between gap-6 lg:gap-12 px-5 lg:px-9 py-7 lg:py-9 bg-surface-card border-2 border-link">
                    <div>
                        <h2 className={h2}>Find my handheld</h2>
                        <p className="mt-2 max-w-[48ch] text-[19px] leading-[1.45]">Eight quick questions about how you play, what you want to play and what you want to spend. About one minute.</p>
                        <span className="mt-5 flex gap-1.5" aria-hidden="true">
                            {QS.map((_, i) => <span key={i} className={`w-6 h-6 ${KEY_BG[i % KEY_BG.length]}`} />)}
                        </span>
                    </div>
                    <span className={`${button.main} shrink-0 min-h-[60px] lg:px-14 text-[20px] group-hover:bg-buy-hover`}>Start</span>
                </Link>
            </div>
        </>
    );
}

/* ---------- Flow ---------- */

function FinderV2Content({ base, count }: { base: string; count: number | null }) {
    const router = useRouter();
    const params = useSearchParams();
    const fresh = !params.get('step') && PARAM.every((k) => !params.get(k));
    const stepParam = params.get('step') || 'q1';
    const step = stepParam === 'results' ? QS.length : stepParam === 'conflict' ? -1 : Math.max(0, Math.min(QS.length - 1, (parseInt(stepParam.slice(1)) || 1) - 1));

    const go = useCallback((p: URLSearchParams) => {
        router.push(`${base}?${p.toString()}`, { scroll: false });
        // The site scrolls an inner box, not the window (see lib/hooks/useScrollRoot.ts),
        // and a query-only change keeps its place, so each step used to open where the
        // last one was scrolled: question 8 showed only its answers on phones.
        (document.querySelector<HTMLElement>('[data-scroll-root]') ?? window).scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }, [router, base]);

    const answer = useCallback((ids: string[]) => {
        const p = new URLSearchParams(params.toString());
        const value = ids.join(',');
        logEvent('finder_answer', { step: step + 1, question: QS[step]?.id, answer: value });
        p.set(PARAM[step], value);
        if (step === 0) {
            if (value === 'gift') p.set('tone_mode', 'gift'); else p.delete('tone_mode');
        }
        if (step === 3 && checkBudgetConflict(p.get('target_tier'), p.get('budget_band'))) {
            p.set('step', 'conflict');
        } else {
            p.set('step', step < QS.length - 1 ? `q${step + 2}` : 'results');
        }
        go(p);
    }, [params, step, go]);

    const editHref = (i: number) => {
        const p = new URLSearchParams(params.toString());
        p.set('step', `q${i + 1}`);
        return `${base}?${p.toString()}`;
    };

    // What Bit says: a reaction to the previous answer, then the nudge for this step.
    const lastAnswer = step > 0 && step < QS.length ? params.get(PARAM[step - 1])?.split(',')[0] : null;
    const reaction = lastAnswer ? LINES.REACTION[lastAnswer] : null;

    const conflict = useMemo(() => (stepParam === 'conflict' ? checkBudgetConflict(params.get('target_tier'), params.get('budget_band')) : null), [stepParam, params]);

    if (stepParam === 'conflict' && conflict) {
        const resolve = (action: 'lower' | 'raise' | 'keep') => {
            logEvent('finder_conflict', { choice: action, tier: params.get('target_tier'), budget: params.get('budget_band') });
            const p = new URLSearchParams(params.toString());
            if (action === 'lower') p.set('target_tier', conflict.lowerTierId);
            if (action === 'raise') p.set('budget_band', conflict.minRequiredBudgetId);
            p.set('step', 'q5');
            go(p);
        };
        return (
            <>
                <StepBand
                    title="Budget or power?"
                    host={<Host says={LINES.CLASH} mood="worried" />}
                >
                    <p className="mt-3 lg:mt-4 max-w-[52ch] text-[19px] lg:text-[21px] leading-[1.5]">
                        Handhelds that run {conflict.tierName} well start around ${conflict.minBudget}. Under ${conflict.budgetVal}, the best experience is {conflict.lowerTier}.
                    </p>
                </StepBand>
                <div className={`${COLUMN} pt-6 lg:pt-10 grid gap-2.5 lg:gap-3.5`}>
                    {[
                        { a: 'lower' as const, t: `Stay under $${conflict.budgetVal}`, d: `Show the best for ${conflict.lowerTier}. Recommended.` },
                        { a: 'raise' as const, t: `Stretch the budget`, d: `Show the cheapest handhelds that do ${conflict.tierName}.` },
                        { a: 'keep' as const, t: 'Keep both as they are', d: 'Show the closest match, even if it is over budget.' },
                    ].map((o, i) => (
                        <button key={o.a} type="button" onClick={() => resolve(o.a)} className={`${answerBox} border-line bg-surface-card hover:border-fg-secondary`}>
                            <Key i={i} />
                            <span className="leading-[1.3]"><span className="block text-[19px] lg:text-[21px] font-bold">{o.t}</span><span className="block mt-0.5 text-[17px] lg:text-[18px] text-fg-secondary">{o.d}</span></span>
                        </button>
                    ))}
                </div>
            </>
        );
    }

    if (fresh) return <Intro base={base} count={count} />;

    if (step === QS.length) {
        return <Results params={params} base={base} onRestart={() => { logEvent('finder_restart'); forgetFinderResults(); go(new URLSearchParams({ step: 'q1' })); }} editHref={editHref} />;
    }

    const initial = params.get(PARAM[step])?.split(',') ?? [];

    const q = QS[step];

    return (
        <>
            <StepBand
                line={(
                    <div className="flex items-center gap-4 lg:gap-6 min-h-[44px]">
                        {step > 0 && (
                            <button type="button" onClick={() => router.back()} className="shrink-0 inline-flex items-center gap-1.5 min-h-[44px] font-semibold hover:underline underline-offset-4">
                                <ArrowLeft size={20} aria-hidden="true" /> Back
                            </button>
                        )}
                        <Progress step={step} params={params} />
                    </div>
                )}
                title={q.question.replace(/^Form Factor - /, '')}
                text={q.subtitle}
                host={<Host says={reaction ?? LINES.PROMPT[step]} sub={reaction ? LINES.PROMPT[step] : null} />}
            />
            <Question step={step} onAnswer={answer} initial={initial} />
        </>
    );
}

export default function FinderV2({ base = '/finder', count = null }: { base?: string; count?: number | null }) {
    return (
        // The start screen is also what the static page holds, so it is there before any script runs.
        <Suspense fallback={<Intro base={base} count={count} />}>
            <FinderV2Content base={base} count={count} />
        </Suspense>
    );
}
