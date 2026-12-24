import Link from '../ui/HoverPrefetchLink';
import { SCORE_WEIGHTS, type CircuitScore } from '../../lib/scoring/circuit-score';
import { CIRCUIT_SCORE_ARTICLE } from '../../lib/articles/slugs';
import { PixelMark } from './PixelIcon';
import Section, { inlineLink, Note } from './Section';

/** Six points in all (owner, Dec 2026): four good and two not so good, and when one side has
 *  fewer the other may use its places. */
export function pickPoints(pros: string[], cons: string[], total = 6, good = 4) {
    const p = pros.slice(0, Math.max(good, total - cons.length));
    return { pros: p, cons: cons.slice(0, total - p.length) };
}

function Bars({ score, wide }: { score: CircuitScore; wide: boolean }) {
    // Without the hand-scored part the other two share its 30 points (circuit-score.ts).
    const spread = score.feel === null ? 100 / (SCORE_WEIGHTS.reach + SCORE_WEIGHTS.polish) : 1;
    const bars = [
        { name: 'How much it plays', got: score.parts.reach, of: Math.round(SCORE_WEIGHTS.reach * spread) },
        { name: 'How well it runs', got: score.parts.polish, of: Math.round(SCORE_WEIGHTS.polish * spread) },
        ...(score.feel === null ? [] : [{ name: 'Everyday use', got: score.parts.feel, of: SCORE_WEIGHTS.feel }]),
    ];
    return (
        <div className={`mt-6 flex flex-col gap-4 ${wide ? 'lg:mt-0 lg:flex-1 lg:flex-row lg:gap-5 xl:gap-7 lg:[&>*]:flex-1 lg:whitespace-nowrap' : ''}`}>
            {bars.map((b) => (
                <div key={b.name}>
                    <div className="flex justify-between gap-3 text-[19px] lg:text-[18px] leading-[1.35]"><span>{b.name}</span><span className="font-bold whitespace-nowrap tabular-nums">{b.got} of {b.of}</span></div>
                    <div aria-hidden="true" className="mt-[7px] h-2.5 bg-track"><div className="h-full bg-link" style={{ width: `${Math.min(100, (b.got / b.of) * 100)}%` }} /></div>
                </div>
            ))}
        </div>
    );
}

function Points({ title, items, mark, tone }: { title: string; items: string[]; mark: 'plus' | 'minus'; tone: string }) {
    return (
        <>
            <h3 className="mb-3.5 text-[22px] leading-[1.25] font-bold">{title}</h3>
            <ul className="flex flex-col gap-[11px] lg:gap-3 text-[19px] leading-[1.4]">
                {items.map((t) => <li key={t} className="flex gap-3"><PixelMark name={mark} className={`mt-[3px] w-5 h-5 ${tone}`} /><span>{t}</span></li>)}
            </ul>
        </>
    );
}

/** The Circuit Score with its three parts, and the good and bad points beside it. */
export default function ScoreSection({ score, pros, cons }: { score: CircuitScore | null; pros: string[]; cons: string[] }) {
    const points = pickPoints(pros, cons);
    const lists = [
        points.pros.length > 0 && <Points key="pros" title="Good" items={points.pros} mark="plus" tone="text-status-success" />,
        points.cons.length > 0 && <Points key="cons" title="Not so good" items={points.cons} mark="minus" tone="text-status-warning" />,
    ].filter(Boolean);
    if (!score && lists.length === 0) return null;

    const number = score && (
        <div className="flex items-end gap-3 whitespace-nowrap">
            <span className="text-[84px] leading-[.8] font-extrabold tracking-[-0.03em] tabular-nums">{score.score}</span>
            <span className="text-[18px] leading-none text-fg-secondary">out of 100</span>
        </div>
    );
    const cols = ['', 'lg:grid-cols-1', 'lg:grid-cols-2', 'lg:grid-cols-3'][lists.length + (score ? 1 : 0)];
    return (
        <Section id="score" title={score ? 'Our score' : 'Good and bad'}>
            {lists.length === 0 && score ? (
                <div className="lg:flex lg:items-center lg:gap-6 xl:gap-10 lg:border lg:border-line lg:px-5 xl:px-7 lg:py-[30px]">{number}<Bars score={score} wide /></div>
            ) : (
                <div className={`grid lg:border lg:border-line ${cols}`}>
                    {score && <div className="lg:px-7 lg:pt-[26px] lg:pb-[30px]">{number}<Bars score={score} wide={false} /><Note className="mt-4 lg:hidden">{NOTE}</Note></div>}
                    {lists.map((l, i) => (
                        <div key={i} className={`lg:mt-0 lg:px-7 lg:pt-[26px] lg:pb-[30px] border-line lg:border-t-0 ${score || i ? 'lg:border-l' : ''} ${i === 0 ? (score ? 'mt-7 pt-[22px] border-t' : '') : 'mt-[26px]'}`}>{l}</div>
                    ))}
                </div>
            )}
            {score && <Note className={`mt-4 ${lists.length ? 'hidden lg:block' : ''}`}>{NOTE}</Note>}
        </Section>
    );
}

const NOTE = <>Price isn’t part of the score. <Link href={`/news/${CIRCUIT_SCORE_ARTICLE}`} className={`${inlineLink} whitespace-nowrap`}>How the score works</Link></>;
