import type { ReactNode } from 'react';
import Link from '../ui/HoverPrefetchLink';
import { pairKey } from '../../lib/arena/indexable';
import { tierRank } from '../../lib/chips/tier';
import type { SimilarRow } from '../../lib/consoles/page-data';
import { money } from '../../lib/utils/money';
import { CroppedPhoto } from './Photo';
import Section, { Note, whole } from './Section';

/* Four handhelds of the same kind and price range, next to this one. Green marks what they do
 * better: a lower price, a stronger chip tier, a higher score (owner, Dec 2026). */

const Good = ({ if: better, children }: { if: boolean; children: ReactNode }) => (better ? <span className="font-bold text-status-success">{children}<span className="sr-only"> (better)</span></span> : <>{children}</>);

/** The photo on a tile in the page's colour, so a black handheld still shows on the dark page. */
function Tile({ row, className }: { row: SimilarRow; className: string }) {
    const m = row.photo?.meta ?? null, ratio = m?.ratio ?? 1;
    return (
        <span className={`shrink-0 flex items-center justify-center bg-band ${m?.backdrop === 'scene' ? '' : 'p-[7px]'} ${className}`}>
            {row.photo && (
                <span className="relative block overflow-hidden" style={m?.backdrop === 'scene' ? { width: '100%', height: '100%' } : { aspectRatio: String(ratio), ...(ratio >= 1.6 ? { width: '100%' } : { height: '100%' }) }}>
                    {m?.backdrop === 'scene'
                        /* eslint-disable-next-line @next/next/no-img-element */
                        ? <img src={row.photo.url} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" />
                        : <CroppedPhoto url={row.photo.url} meta={m} alt="" />}
                </span>
            )}
        </span>
    );
}

const inches = (n: number | null) => (n ? `${Number(n.toFixed(2))}″` : null);

export default function SimilarSection({ self, rows }: { self: SimilarRow; rows: SimilarRow[] }) {
    if (rows.length === 0) return null;
    const cheaper = (r: SimilarRow) => !!r.price && !!self.price && r.price < self.price;
    const stronger = (r: SimilarRow) => tierRank(r.tier) !== null && tierRank(self.tier) !== null && tierRank(r.tier)! > tierRank(self.tier)!;
    const higher = (r: SimilarRow) => r.score !== null && self.score !== null && r.score > self.score;
    const any = rows.some((r) => cheaper(r) || stronger(r) || higher(r));
    const all = [self, ...rows];
    const show = { price: all.some((r) => r.price), screen: all.some((r) => r.screen), chip: all.some((r) => r.chip), score: all.some((r) => r.score !== null) };
    const cell = 'py-2.5 pl-6 border-b border-line text-left align-middle';
    const unknown = <span className="text-fg-secondary">Not known</span>;

    return (
        <Section id="similar" title="Similar handhelds">
            {/* Phones: a list. */}
            <ul className="lg:hidden border-b border-line">
                {rows.map((r) => (
                    <li key={r.slug} className="border-t border-line">
                        <Link href={`/consoles/${r.slug}`} className="flex items-center gap-3.5 py-3.5 text-fg leading-[1.35]">
                            <Tile row={r} className="w-[88px] h-14" />
                            <span className="flex-1 min-w-0">
                                <span className="block text-[19px] font-bold">{whole(r.name)}</span>
                                <span className="mt-0.5 flex items-baseline justify-between gap-3 text-[17px] text-fg-secondary">
                                    <span>
                                        {r.screen && `${inches(r.screen)} screen`}
                                        {r.score !== null && <>{r.screen ? ', score ' : 'Score '}<Good if={higher(r)}>{r.score}</Good></>}
                                    </span>
                                    {r.price && <span className="text-[19px] font-bold text-fg tabular-nums"><Good if={cheaper(r)}>{money(r.price)}</Good></span>}
                                </span>
                                {r.chip && (
                                    <span className="block text-[17px] text-fg-secondary">
                                        {r.chip}{r.tier && <>, <Good if={stronger(r)}><span className="whitespace-nowrap">{r.tier} tier</span></Good></>}
                                    </span>
                                )}
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>

            {/* Computers: a table with this console on top. */}
            <table className="hidden lg:table w-full border-separate border-spacing-0 border border-line border-b-0 text-[19px] leading-[1.35]">
                <thead>
                    <tr className="text-[18px] text-fg-secondary">
                        {([['Handheld', true, 'w-[42%] !pl-6'], ['Price', show.price, ''], ['Screen', show.screen, ''], ['Chip', show.chip, ''], ['Score', show.score, '']] as const)
                            .filter(([, on]) => on)
                            .map(([h, , w]) => <th key={h} scope="col" className={`${cell} !py-3.5 font-normal ${w}`}>{h}</th>)}
                        <th scope="col" className={`${cell} !py-3.5`}><span className="sr-only">Compare</span></th>
                    </tr>
                </thead>
                <tbody>
                    {all.map((r, i) => {
                        const me = i === 0;
                        return (
                            <tr key={r.slug} className={me ? 'bg-surface-card' : ''}>
                                <th scope="row" className={`${cell} !pl-2.5 font-bold`}>
                                    {me
                                        ? <span className="flex items-center gap-5"><Tile row={r} className="w-[104px] h-[65px]" />{whole(r.name)}</span>
                                        : <Link href={`/consoles/${r.slug}`} className="flex items-center gap-5 text-fg hover:underline underline-offset-4"><Tile row={r} className="w-[104px] h-[65px]" />{whole(r.name)}</Link>}
                                </th>
                                {show.price && <td className={`${cell} tabular-nums`}>{r.price ? <Good if={!me && cheaper(r)}>{money(r.price)}</Good> : unknown}</td>}
                                {show.screen && <td className={cell}>{inches(r.screen) ?? unknown}</td>}
                                {show.chip && (
                                    <td className={cell}>
                                        {r.chip ?? unknown}
                                        {r.tier && <span className="block text-[17px] text-fg-secondary"><Good if={!me && stronger(r)}>{r.tier} tier</Good></span>}
                                    </td>
                                )}
                                {show.score && <td className={`${cell} tabular-nums`}>{r.score !== null ? <Good if={!me && higher(r)}>{r.score}</Good> : <span className="text-fg-secondary">None yet</span>}</td>}
                                <td className={`${cell} pr-6 text-[18px] whitespace-nowrap`}>
                                    {me ? <span className="text-fg-secondary">This page</span> : <Link href={`/arena/${pairKey(self.slug, r.slug)}`} aria-label={`Compare with ${r.name}`} className="font-semibold text-link hover:text-fg hover:underline underline-offset-4">Compare</Link>}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
            {any && <Note className="mt-3.5 lg:mt-4">Green is better than the {whole(self.name)}.</Note>}
        </Section>
    );
}
