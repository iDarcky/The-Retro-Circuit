'use client';

/* The Finder: Bit hosts eight quick questions, reacts to each answer and presents the
 * match. On the design system since 2026-11-30 (tokens, Geist, sentence case). Same URL parameters and server action as the original Finder,
 * so links, analytics and the matching logic are shared. */

import { Suspense, useCallback, useEffect, useMemo, useState, type MouseEvent } from 'react';
import Link from '../ui/HoverPrefetchLink';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Check, RotateCcw } from 'lucide-react';
import Bit from '../brand/Bit';
import { DOT_GRID } from '../arena-v2/side';
import { checkBudgetConflict } from '../../lib/finder/budget-conflict';
import { QUESTIONS } from '../../lib/finder/questions';
import { getFinderResults, type FinderResultConsole } from '../../app/finder/actions';
import { logEvent, setVia } from '../../lib/analytics/events';
import ShopButtons from '../shop/ShopButtons';
import { pairKey } from '../../lib/arena/indexable';
import * as LINES from './bit-lines';
import { rememberFinderResults, forgetFinderResults } from './FinderReturnBanner';
import FinderShare from './FinderShare';
import type { FinderCardData } from '../../lib/share/finder-card';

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
const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500';

/* ---------- Bit with a speech bubble ---------- */

function Host({ says, sub, mood = 'idle' }: { says: string; sub?: string | null; mood?: 'idle' | 'happy' | 'worried' }) {
    return (
        <div className="flex items-end gap-3 lg:flex-col lg:items-start lg:gap-4" aria-live="polite">
            <div className="shrink-0 lg:order-2">
                <span className="lg:hidden"><Bit size={64} /></span>
                <span className="hidden lg:block"><Bit size={190} /></span>
            </div>
            <div
                key={says}
                className={`relative lg:order-1 border-2 px-4 py-3 motion-safe:animate-[floatIn_350ms_ease-out_both] ${mood === 'worried' ? 'border-orange-500 bg-orange-500 text-black' : 'border-white bg-white text-black'} mb-4 lg:mb-0 max-w-[30ch]`}
            >
                <p className="font-pixel text-ds-caption leading-relaxed">{says}</p>
                {sub && <p className="mt-2 text-ds-label font-normal leading-snug text-zinc-700">{sub}</p>}
                {/* stepped tail: points left at Bit on phones, down on desktop */}
                <span className={`absolute w-2 h-2 -left-2.5 bottom-3 lg:left-10 lg:-bottom-2.5 ${mood === 'worried' ? 'bg-orange-500' : 'bg-white'}`} />
                <span className={`absolute w-2 h-2 -left-[18px] bottom-1 lg:left-8 lg:bottom-auto lg:-bottom-[18px] ${mood === 'worried' ? 'bg-orange-500' : 'bg-white'}`} />
            </div>
        </div>
    );
}

/* ---------- Progress: eight blocks in the signal colours ---------- */

function Progress({ step, params }: { step: number; params: URLSearchParams }) {
    return (
        <div className="flex items-center gap-3">
            <span className="font-mono text-ds-caption text-fg-secondary shrink-0 tabular-nums">{String(Math.min(step + 1, QS.length)).padStart(2, '0')} / {String(QS.length).padStart(2, '0')}</span>
            <span className="flex flex-1 gap-1" aria-hidden>
                {QS.map((_, i) => {
                    // An answered question fills in the colour of the answer; several
                    // must-haves split the block into their colours.
                    const picked = i === step ? [] : pickedIndexes(i, params.get(PARAM[i]));
                    if (picked.length) {
                        return (
                            <span key={i} className="h-2 flex-1 flex">
                                {picked.map((k) => <span key={k} className={`h-full flex-1 ${KEY_BG[k]} motion-safe:animate-[floatIn_300ms_ease-out_both]`} />)}
                            </span>
                        );
                    }
                    return <span key={i} className={`h-2 flex-1 motion-safe:transition-colors motion-safe:duration-300 ${i === step ? 'bg-fg' : 'bg-line-strong'}`} />;
                })}
            </span>
        </div>
    );
}

/* ---------- One question ---------- */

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
        <div key={step} className="motion-safe:animate-[floatIn_400ms_ease-out_both]">
            <h2 className="text-2xl md:text-4xl font-semibold tracking-[-0.02em] leading-tight text-fg">{q.question.replace(/^Form Factor - /, '')}</h2>
            {q.subtitle && <p className="hidden sm:block mt-3 text-ds-body text-fg-secondary max-w-[60ch]">{q.subtitle}</p>}
            <div className={`mt-5 sm:mt-8 grid gap-2 ${q.options.length > 4 ? 'sm:grid-cols-2' : 'sm:grid-cols-2'}`}>
                {q.options.map((o, i) => {
                    const on = picked.includes(o.id);
                    return (
                        <button
                            key={o.id}
                            type="button"
                            onClick={() => choose(o.id)}
                            aria-pressed={on}
                            className={`group text-left flex items-start gap-4 border px-4 py-3 sm:py-4 transition-colors ${on ? 'bg-fg text-surface-page border-fg' : 'bg-surface-card border-line hover:bg-surface-raised hover:border-fg-muted'} ${focus}`}
                        >
                            <span className={`shrink-0 w-8 h-8 flex items-center justify-center font-pixel text-ds-caption text-black ${KEY_BG[i]} ${on ? 'outline outline-2 outline-offset-0 outline-black' : ''} motion-safe:transition-transform group-active:translate-y-0.5`}>
                                {on && q.multiSelect ? <Check size={14} /> : String.fromCharCode(65 + i)}
                            </span>
                            <span className="min-w-0">
                                <span className="block text-ds-body font-semibold leading-snug">{o.label}</span>
                                {o.description && <span className={`block mt-0.5 text-ds-label font-normal ${on ? 'text-zinc-600' : 'text-fg-secondary'}`}>{o.description.charAt(0).toUpperCase() + o.description.slice(1)}</span>}
                            </span>
                        </button>
                    );
                })}
            </div>
            {q.multiSelect && (
                <button
                    type="button"
                    onClick={() => onAnswer(picked.length ? picked : ['none'])}
                    className={`mt-6 bg-violet-600 text-white font-mono text-ds-label px-6 py-3 hover:bg-violet-500 transition-colors ${focus}`}
                >
                    {picked.length && !picked.includes('none') ? `Continue with ${picked.length} must-have${picked.length > 1 ? 's' : ''}` : 'Continue'}
                </button>
            )}
            <p className="mt-6 hidden md:block font-mono text-ds-caption text-fg-muted">Tip: press A to {String.fromCharCode(64 + q.options.length)} to answer{q.multiSelect ? ', Enter to continue' : ''}.</p>
        </div>
    );
}

/* ---------- Results ---------- */

const LABEL_COLOR = ['bg-violet-500', 'bg-cyan-500', 'bg-rose-500'];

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
            <div className="grid lg:grid-cols-[220px_1fr] gap-5 sm:gap-8 lg:gap-16 items-start">
                <Host says={LINES.LOADING} />
                <div className="space-y-2" aria-hidden>
                    {[0, 1, 2].map((i) => <div key={i} className="h-24 bg-surface-card border border-line motion-safe:animate-pulse" style={{ animationDelay: `${i * 150}ms` }} />)}
                </div>
            </div>
        );
    }

    if (results.length === 0) {
        return (
            <div className="grid lg:grid-cols-[220px_1fr] gap-5 sm:gap-8 lg:gap-16 items-start">
                <Host says={LINES.NONE} mood="worried" />
                <div>
                    <h2 className="text-2xl md:text-4xl font-semibold tracking-[-0.02em] text-fg">No match yet</h2>
                    <div className="mt-6 flex flex-wrap gap-3">
                        <Link href={editHref(6)} className={`bg-violet-600 text-white font-mono text-ds-label px-6 py-3 hover:bg-violet-500 transition-colors ${focus}`}>Change must-haves</Link>
                        <button type="button" onClick={onRestart} className={`border border-fg-muted text-fg font-mono text-ds-label px-6 py-3 hover:bg-fg hover:text-surface-page transition-colors ${focus}`}>Start over</button>
                    </div>
                </div>
            </div>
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
    const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}${base}?${key}` : `${base}?${key}`;
    const note = LINES.relaxedNote(winner._relaxed_features) ?? LINES.overBudgetNote(winner.price, params.get('budget_band'), others);

    return (
        <div className="grid lg:grid-cols-[220px_1fr] gap-5 sm:gap-8 lg:gap-16 items-start" onClickCapture={onPick}>
            <div className="lg:sticky lg:top-28">
                <Host says={gift ? LINES.FOUND_GIFT : LINES.FOUND} sub={note} mood={note ? 'worried' : 'happy'} />
            </div>

            <div className="min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <h2 className="font-pixel text-ds-title text-violet-400">{gift ? 'Gift picks' : 'Your matches'}</h2>
                    <FinderShare data={shareData} url={shareUrl} />
                </div>

                {/* Winner */}
                <article className="mt-4 bg-violet-600 text-white grid sm:grid-cols-[minmax(0,200px)_1fr] gap-6 p-6 md:p-8 motion-safe:animate-[floatIn_600ms_ease-out_both]" style={DOT_GRID}>
                    <div className="relative aspect-[4/3] sm:aspect-square">
                        {winner.image_url && (
                            <span className="absolute inset-0 motion-safe:animate-[spriteBob_1.6s_steps(2,jump-none)_infinite]">
                                <Image src={winner.image_url} alt={winner.name} fill sizes="200px" className="object-contain" priority />
                            </span>
                        )}
                    </div>
                    <div className="min-w-0">
                        <span className="inline-block bg-white text-black font-mono text-ds-caption px-2 py-1">{winner.match_label ?? 'Best match'}</span>
                        <p className="mt-4 font-mono text-ds-caption text-violet-100">{winner.manufacturer?.name}</p>
                        <h3 className="text-3xl md:text-5xl font-semibold tracking-[-0.03em] leading-[1.05]">{winner.name}</h3>
                        {winner.price ? <p className="mt-3 text-ds-number tabular-nums">${winner.price}</p> : null}
                        {winner.match_reason && <p className="mt-4 text-ds-body text-violet-50 leading-relaxed max-w-[56ch]">{winner.match_reason}</p>}
                        <div className="mt-6 flex flex-wrap gap-3">
                            <ShopButtons shops={winner.shops ?? []} placement="finder_winner" product={winner.name} price={winner.price} tone="white" label="long" className="w-full sm:w-auto [&>a]:px-5" />
                            <Link href={`/consoles/${winner.slug}`} onClick={remember} className={`border border-white/60 font-mono text-ds-label px-5 py-3 hover:bg-white hover:text-black transition-colors ${focus}`}>Full specs</Link>
                        </div>
                    </div>
                </article>

                {/* Alternatives */}
                {others.length > 0 && (
                    <div className="mt-2 grid sm:grid-cols-2 gap-2">
                        {others.map((r, i) => (
                            <article key={r.id} className="bg-surface-card border border-line p-5 flex flex-col motion-safe:animate-[floatIn_600ms_ease-out_both]" style={{ animationDelay: `${150 + i * 120}ms` }}>
                                <div className="flex items-start gap-4">
                                    <span className="relative w-20 h-20 shrink-0">{r.image_url && <Image src={r.image_url} alt="" fill sizes="80px" className="object-contain" />}</span>
                                    <div className="min-w-0">
                                        <span className={`inline-block ${LABEL_COLOR[i + 1]} text-black font-mono text-ds-caption px-2 py-0.5`}>{r.match_label ?? 'Also great'}</span>
                                        <h3 className="mt-2 text-ds-heading font-semibold leading-tight text-fg">{r.name}</h3>
                                        {r.price ? <p className="mt-1 text-ds-body font-semibold tabular-nums text-fg">${r.price}</p> : null}
                                    </div>
                                </div>
                                {r.match_reason && <p className="mt-4 text-ds-label font-normal text-fg-secondary leading-relaxed">{r.match_reason}</p>}
                                <div className="mt-auto pt-5 flex flex-wrap gap-x-5 gap-y-2 font-mono text-ds-caption">
                                    <Link href={`/consoles/${r.slug}`} onClick={remember} className={`text-fg hover:text-violet-400 ${focus}`}>Full specs</Link>
                                    <Link href={`/arena/${pairKey(winner.slug, r.slug)}`} onClick={remember} className={`text-violet-400 hover:text-fg ${focus}`}>Compare with {winner.name}</Link>
                                    <ShopLinks r={r} className={`text-fg-secondary hover:text-fg underline underline-offset-4 decoration-line ${focus}`} />
                                </div>
                            </article>
                        ))}
                    </div>
                )}

                {/* Your answers */}
                <section className="mt-12" aria-labelledby="answers-heading">
                    <h2 id="answers-heading" className="font-pixel text-ds-title text-fg">Your answers</h2>
                    <ul className="mt-4 flex flex-wrap gap-2">
                        {PARAM.map((p, i) => {
                            const label = answerLabel(i, params.get(p));
                            if (!label) return null;
                            const colors = pickedIndexes(i, params.get(p));
                            return (
                                <li key={p}>
                                    <Link href={editHref(i)} className={`group inline-flex items-center gap-2 bg-surface-card border border-line px-3 py-2 text-ds-label text-fg hover:bg-fg hover:text-surface-page transition-colors ${focus}`}>
                                        <span className="flex">{colors.map((k) => <span key={k} className={`w-2 h-2 ${KEY_BG[k]}`} />)}</span>{label}
                                        <span className="font-mono text-ds-caption text-fg-muted group-hover:text-surface-page">Change</span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                    <button type="button" onClick={onRestart} className={`mt-6 inline-flex items-center gap-2 font-mono text-ds-label text-fg-secondary hover:text-fg ${focus}`}>
                        <RotateCcw size={14} /> Start over
                    </button>
                </section>
            </div>
        </div>
    );
}

/* ---------- Start screen ----------
 * What /finder shows before the first question: one clear way in. The eight blocks are
 * the eight questions in the answer colours. Room is left below for more quizzes later. */

function Intro({ base }: { base: string }) {
    return (
        <Link
            href={`${base}?step=q1`}
            className={`group flex flex-col md:flex-row md:items-center gap-8 md:gap-10 justify-between bg-surface-card border border-violet-500 hover:bg-surface-raised transition-colors px-6 py-8 md:px-10 md:py-10 ${focus}`}
        >
            <div className="flex flex-col gap-3 max-w-[60ch]">
                <span className="self-start bg-violet-500 text-black font-mono text-ds-caption px-2 py-1">Start here</span>
                <h2 className="text-3xl md:text-4xl font-semibold tracking-[-0.02em] text-fg">Find my handheld</h2>
                <p className="text-ds-body text-fg-secondary">
                    Eight quick questions about how you play, what you want to play and what you want to spend. About one minute.
                </p>
            </div>
            <div className="flex items-center gap-6 shrink-0">
                <span className="flex gap-1.5" aria-hidden="true">
                    {QS.map((_, i) => <span key={i} className={`w-4 h-4 md:w-5 md:h-5 ${KEY_BG[i % KEY_BG.length]}`} />)}
                </span>
                <span className="bg-violet-600 group-hover:bg-violet-500 text-white font-semibold text-ds-body px-5 py-3 transition-colors">Start</span>
            </div>
        </Link>
    );
}

/* ---------- Flow ---------- */

function FinderV2Content({ base }: { base: string }) {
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
            <div className="grid lg:grid-cols-[220px_1fr] gap-5 sm:gap-8 lg:gap-16 items-start">
                <Host says={LINES.CLASH} mood="worried" />
                <div className="motion-safe:animate-[floatIn_400ms_ease-out_both]">
                    <h2 className="text-2xl md:text-4xl font-semibold tracking-[-0.02em] leading-tight text-fg">Budget or power?</h2>
                    <p className="mt-3 text-ds-body text-fg-secondary max-w-[60ch]">
                        Handhelds that run {conflict.tierName} well start around ${conflict.minBudget}. Under ${conflict.budgetVal}, the best experience is {conflict.lowerTier}.
                    </p>
                    <div className="mt-8 grid gap-2">
                        {[
                            { a: 'lower' as const, t: `Stay under $${conflict.budgetVal}`, d: `Show the best for ${conflict.lowerTier}. Recommended.` },
                            { a: 'raise' as const, t: `Stretch the budget`, d: `Show the cheapest handhelds that do ${conflict.tierName}.` },
                            { a: 'keep' as const, t: 'Keep both as they are', d: 'Show the closest match, even if it is over budget.' },
                        ].map((o, i) => (
                            <button key={o.a} type="button" onClick={() => resolve(o.a)} className={`text-left flex items-start gap-4 bg-surface-card border border-line px-4 py-4 hover:bg-surface-raised hover:border-fg-muted transition-colors ${focus}`}>
                                <span className={`shrink-0 w-8 h-8 flex items-center justify-center font-pixel text-ds-caption text-black ${KEY_BG[i]}`}>{String.fromCharCode(65 + i)}</span>
                                <span><span className="block text-ds-body font-semibold text-fg">{o.t}</span><span className="block mt-0.5 text-ds-label font-normal text-fg-secondary">{o.d}</span></span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    if (fresh) return <Intro base={base} />;

    if (step === QS.length) {
        return <Results params={params} base={base} onRestart={() => { logEvent('finder_restart'); forgetFinderResults(); go(new URLSearchParams({ step: 'q1' })); }} editHref={editHref} />;
    }

    const initial = params.get(PARAM[step])?.split(',') ?? [];

    return (
        <div className="grid lg:grid-cols-[220px_1fr] gap-5 sm:gap-8 lg:gap-16 items-start">
            <div className="lg:sticky lg:top-28">
                <Host says={reaction ?? LINES.PROMPT[step]} sub={reaction ? LINES.PROMPT[step] : null} />
            </div>
            <div className="min-w-0">
                <div className="flex items-center gap-4 mb-8">
                    {step > 0 && (
                        <button type="button" onClick={() => router.back()} className={`shrink-0 inline-flex items-center gap-1.5 font-mono text-ds-caption text-fg-secondary hover:text-fg ${focus}`}>
                            <ArrowLeft size={14} /> Back
                        </button>
                    )}
                    <div className="flex-1"><Progress step={step} params={params} /></div>
                </div>
                <Question step={step} onAnswer={answer} initial={initial} />
            </div>
        </div>
    );
}

export default function FinderV2({ base = '/finder' }: { base?: string }) {
    return (
        <Suspense fallback={<div className="min-h-[60vh]" />}>
            <FinderV2Content base={base} />
        </Suspense>
    );
}
