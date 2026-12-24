import Link from '../ui/HoverPrefetchLink';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Components } from 'react-markdown';
import type { Article, ConsoleBlock } from '../../lib/articles';
import { slugifyHeading } from '../../lib/articles';
import type { ConsoleDetails } from '../../lib/types';
import ConsolePick from './ConsolePick';
import Questions from '../look/Questions';
import Tile from '../look/Tile';
import { h2 as h2Class, inlineLink, whole } from '../look/styles';

const textOf = (children: any): string =>
    Array.isArray(children) ? children.map(textOf).join('') : typeof children === 'string' ? children : children?.props ? textOf(children.props.children) : '';

const heading = `${h2Class} mt-12 lg:mt-14 mb-4 scroll-mt-6 text-balance`;

const md: Components = {
    h2: ({ children }) => <h2 id={slugifyHeading(textOf(children))} className={heading}>{children}</h2>,
    h3: ({ children }) => <h3 className="mt-9 mb-3 text-[24px] leading-[1.25] font-bold">{children}</h3>,
    p: ({ children }) => <p className="mb-5">{children}</p>,
    ul: ({ children }) => <ul className="list-[square] pl-6 mb-6 space-y-2 marker:text-link">{children}</ul>,
    ol: ({ children }) => <ol className="list-decimal pl-7 mb-6 space-y-2 marker:text-link marker:font-bold">{children}</ol>,
    strong: ({ children }) => <strong className="font-bold">{children}</strong>,
    blockquote: ({ children }) => <blockquote className="my-7 px-5 lg:px-7 pt-5 pb-0.5 bg-surface-card text-[20px]">{children}</blockquote>,
    a: ({ href = '', children }) =>
        href.startsWith('/')
            ? <Link href={href} className={inlineLink}>{children}</Link>
            : <a href={href} target="_blank" rel="noopener noreferrer" className={inlineLink}>{children}</a>,
    table: ({ children }) => (
        <div className="overflow-x-auto my-7 border border-line">
            <table className="w-full border-collapse text-[18px] leading-[1.4]">{children}</table>
        </div>
    ),
    th: ({ children }) => <th className="px-4 py-3 text-left font-normal text-[17px] text-fg-secondary border-b border-line">{children}</th>,
    td: ({ children }) => <td className="px-4 py-3 align-top border-b border-line [tr:last-child>&]:border-b-0">{children}</td>,
    img: ({ src, alt }) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={typeof src === 'string' ? src : ''} alt={alt || ''} className="w-full my-7" loading="lazy" />
    ),
    hr: () => <hr className="border-0 border-t border-line my-10" />,
};

/* A console the database doesn't have yet ("trimui-brick-hammer") falls back to its
 * name: field, or the slug read as words. */
function fallbackName(b: ConsoleBlock): string {
    return b.name || b.slug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

/** The quick-picks table (2026-12-01): picture, pick, name, what it plays, and the price
 * the writer checked. Every labelled box gets a row, published or not. */
export function QuickPicks({ article, consoles }: { article: Article; consoles: Map<string, ConsoleDetails> }) {
    const rows = article.blocks.flatMap((b) => (b.type === 'console' && b.label ? [{ b, c: consoles.get(b.slug) }] : []));
    if (rows.length < 2) return null;
    return (
        <ul className="my-6 border border-line">
            {rows.map(({ b, c }) => {
                const launch = Number((c?.specs as any)?.price_launch_usd);
                const price = b.price || (launch > 0 ? `$${Math.round(launch).toLocaleString('en-US')}` : null);
                const name = whole(c ? [c.manufacturer?.name, c.name].filter(Boolean).join(' ') : fallbackName(b));
                return (
                    <li key={b.slug} className="flex items-stretch border-t border-line first:border-t-0">
                        <Tile src={c?.image_url} kind={(c as any)?.device_category} sizes="110px" pad="p-2.5" className="shrink-0 w-[92px] sm:w-[110px] min-h-[92px] [&>span]:text-[16px]" />
                        <span className="grow min-w-0 self-center px-4 lg:px-5 py-3 leading-[1.35]">
                            <span className="block text-[17px] text-fg-secondary">{b.label}</span>
                            {c
                                ? <a href={`#pick-${b.slug}`} className="inline-block text-[19px] lg:text-[20px] font-bold text-link underline underline-offset-4 decoration-1 hover:text-fg">{name}</a>
                                : <span className="block text-[19px] lg:text-[20px] font-bold">{name}</span>}
                            {b.plays && <span className="block text-[17px]">Plays up to {b.plays}</span>}
                            {price && <span className="sm:hidden block font-bold">{price}</span>}
                        </span>
                        {price && <span className="hidden sm:block self-center pr-5 lg:pr-6 text-[20px] font-bold whitespace-nowrap">{price}</span>}
                    </li>
                );
            })}
        </ul>
    );
}

export function hasQuickPicks(article: Article): boolean {
    return article.blocks.filter((b) => b.type === 'console' && b.label).length >= 2;
}

/**
 * Split the blocks so the quick-picks table lands after the intro: before the first
 * `##` heading, or before the first console box if the intro runs straight into one.
 */
function withQuickPicksSlot(blocks: Article['blocks']): (Article['blocks'][number] | { type: 'quickpicks' })[] {
    const out: (Article['blocks'][number] | { type: 'quickpicks' })[] = [];
    let placed = false;
    for (const b of blocks) {
        if (!placed && b.type === 'markdown') {
            const m = b.text.match(/^##\s/m);
            if (m && m.index !== undefined) {
                const before = b.text.slice(0, m.index).trim();
                if (before) out.push({ type: 'markdown', text: before });
                out.push({ type: 'quickpicks' });
                out.push({ type: 'markdown', text: b.text.slice(m.index) });
                placed = true;
                continue;
            }
        }
        if (!placed && b.type === 'console') {
            out.push({ type: 'quickpicks' });
            placed = true;
        }
        out.push(b);
    }
    return out;
}

export default function ArticleBody({ article, consoles }: { article: Article; consoles: Map<string, ConsoleDetails> }) {
    const picks = article.blocks.flatMap((b) => (b.type === 'console' && consoles.get(b.slug) ? [consoles.get(b.slug)!] : []));
    const showQuick = hasQuickPicks(article);
    return (
        <>
            {withQuickPicksSlot(article.blocks).map((block, i) => {
                if (block.type === 'quickpicks') {
                    if (!showQuick) return null;
                    return (
                        <div key={i}>
                            <h2 id="quick-picks" className={heading}>Quick picks</h2>
                            <QuickPicks article={article} consoles={consoles} />
                        </div>
                    );
                }
                if (block.type === 'markdown') {
                    return (
                        <ReactMarkdown key={i} remarkPlugins={[remarkGfm]} components={md}>
                            {block.text}
                        </ReactMarkdown>
                    );
                }
                if (block.type === 'console') {
                    const c = consoles.get(block.slug);
                    if (!c) return null;
                    const idx = picks.indexOf(c);
                    const rival = picks[idx + 1] ?? (idx > 0 ? picks[idx - 1] : undefined);
                    return (
                        <div key={i} id={`pick-${block.slug}`} className="scroll-mt-6">
                            <ConsolePick block={block} console={c} rival={rival} n={article.blocks.filter((x) => x.type === 'console').indexOf(block) + 1} />
                        </div>
                    );
                }
                return <div key={i} className="my-7"><Questions items={block.items} /></div>;
            })}
        </>
    );
}
