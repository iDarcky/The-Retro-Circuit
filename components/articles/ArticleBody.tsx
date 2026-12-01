import Link from '../ui/HoverPrefetchLink';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Components } from 'react-markdown';
import type { Article, ConsoleBlock } from '../../lib/articles';
import { slugifyHeading } from '../../lib/articles';
import type { ConsoleDetails } from '../../lib/types';
import ConsolePick from './ConsolePick';

const textOf = (children: any): string =>
    Array.isArray(children) ? children.map(textOf).join('') : typeof children === 'string' ? children : children?.props ? textOf(children.props.children) : '';

const md: Components = {
    h2: ({ children }) => (
        <h2 id={slugifyHeading(textOf(children))} className="font-sans font-bold text-[26px] leading-tight text-fg mt-12 mb-4 scroll-mt-24">
            {children}
        </h2>
    ),
    h3: ({ children }) => <h3 className="font-sans font-semibold text-xl text-fg mt-8 mb-3">{children}</h3>,
    p: ({ children }) => <p className="text-[17px] leading-[1.7] text-fg-secondary mb-5">{children}</p>,
    ul: ({ children }) => <ul className="list-disc pl-6 mb-5 text-[17px] text-fg-secondary space-y-1.5">{children}</ul>,
    ol: ({ children }) => <ol className="list-decimal pl-6 mb-5 text-[17px] text-fg-secondary space-y-1.5">{children}</ol>,
    strong: ({ children }) => <strong className="text-fg font-semibold">{children}</strong>,
    blockquote: ({ children }) => <blockquote className="border-l-2 border-page pl-4 my-6 text-fg-secondary">{children}</blockquote>,
    a: ({ href = '', children }) =>
        href.startsWith('/') ? (
            <Link href={href} className="text-page underline underline-offset-4 decoration-page/40 hover:decoration-page">
                {children}
            </Link>
        ) : (
            <a href={href} target="_blank" rel="noopener noreferrer" className="text-page underline underline-offset-4 decoration-page/40 hover:decoration-page">
                {children}
            </a>
        ),
    table: ({ children }) => (
        <div className="overflow-x-auto border border-line my-6">
            <table className="w-full border-collapse text-[15px]">{children}</table>
        </div>
    ),
    th: ({ children }) => <th className="text-left font-mono text-xs font-medium text-fg-muted px-3.5 py-3 border-b border-line">{children}</th>,
    td: ({ children }) => <td className="px-3.5 py-3 border-b border-line text-fg-secondary">{children}</td>,
    img: ({ src, alt }) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={typeof src === 'string' ? src : ''} alt={alt || ''} className="w-full border border-line my-6" loading="lazy" />
    ),
    hr: () => <hr className="border-0 border-t border-line my-10" />,
};

/** The quick-picks table, built from the labelled console boxes in the article. */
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
        <ul className="my-6 border border-line list-none p-0">
            {rows.map(({ b, c }) => {
                const launch = Number((c?.specs as any)?.price_launch_usd);
                const price = b.price || (launch > 0 ? `$${Math.round(launch)}` : null);
                const name = c ? [c.manufacturer?.name, c.name].filter(Boolean).join(' ') : fallbackName(b);
                return (
                    <li key={b.slug} className="grid grid-cols-[52px_minmax(0,1fr)] sm:grid-cols-[64px_minmax(0,1fr)_auto] gap-x-3.5 gap-y-0.5 items-center px-3.5 py-3 border-t border-line first:border-t-0">
                        <span className="row-span-2 sm:row-span-1 w-[52px] h-11 sm:w-16 sm:h-[52px] bg-surface-raised border border-line flex items-center justify-center p-1.5">
                            {c?.image_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={c.image_url} alt="" loading="lazy" className="max-w-full max-h-full object-contain" />
                            ) : (
                                <span aria-hidden="true" className="font-pixel text-ds-caption text-fg-muted">?</span>
                            )}
                        </span>
                        <span className="min-w-0">
                            <span className="block font-mono text-ds-caption text-page">{b.label}</span>
                            {c ? (
                                <a href={`#pick-${b.slug}`} className="font-semibold text-fg underline underline-offset-4 decoration-page/40 hover:decoration-page">
                                    {name}
                                </a>
                            ) : (
                                <span className="font-semibold text-fg">{name}</span>
                            )}
                            {b.plays && <span className="block text-ds-label text-fg-secondary">Plays up to {b.plays}</span>}
                        </span>
                        {price && (
                            <span className="col-start-2 sm:col-start-auto font-mono font-semibold text-ds-label sm:text-ds-body text-fg sm:text-right whitespace-nowrap">{price}</span>
                        )}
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
                            <h2 id="quick-picks" className="font-sans font-bold text-[26px] leading-tight text-fg mt-12 mb-4 scroll-mt-24">
                                Quick picks
                            </h2>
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
                        <div key={i} id={`pick-${block.slug}`} className="scroll-mt-24">
                            <ConsolePick block={block} console={c} rival={rival} n={article.blocks.filter((x) => x.type === 'console').indexOf(block) + 1} />
                        </div>
                    );
                }
                return (
                    <div key={i} className="my-6">
                        {block.items.map((it) => (
                            <details key={it.q} className="border-t border-line last:border-b py-3.5 group">
                                <summary className="cursor-pointer font-semibold text-[17px] text-fg min-h-[28px] marker:text-page">{it.q}</summary>
                                <p className="mt-2.5 mb-0 text-fg-secondary">{it.a}</p>
                            </details>
                        ))}
                    </div>
                );
            })}
        </>
    );
}
