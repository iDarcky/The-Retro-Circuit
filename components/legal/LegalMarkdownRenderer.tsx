import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

/** Anchor id for a numbered legal heading, e.g. "4. Acceptable use" → "acceptable-use". */
export function legalSlug(text: string) {
    return text.replace(/^\d+\.\s*/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function textOf(children: React.ReactNode): string {
    let text = '';
    React.Children.forEach(children, (child) => {
        if (typeof child === 'string' || typeof child === 'number') text += child;
        else if (React.isValidElement<{ children?: React.ReactNode }>(child)) text += textOf(child.props.children);
    });
    return text;
}

/** Long-form legal text on the design system: Geist reading text, numbered headings with
 *  the number in the page colour, 1px token borders, no shadows. The markdown's own h1 and
 *  "Last updated" line are lifted into the page header by the page, not rendered here. */
export default function LegalMarkdownRenderer({ content }: { content: string }) {
    return (
        <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
                h1: () => null,
                h2: ({ children }) => {
                    const text = textOf(children);
                    const m = text.match(/^(\d+)\.\s*(.*)$/);
                    return (
                        <h2 id={legalSlug(text)} className="scroll-mt-24 mt-12 first:mt-0 mb-4 flex items-baseline gap-3 text-ds-heading text-fg">
                            {m ? (
                                <>
                                    <span className="font-mono text-ds-label text-page tabular-nums">{m[1]}.</span>
                                    <span>{m[2]}</span>
                                </>
                            ) : children}
                        </h2>
                    );
                },
                h3: ({ children }) => <h3 className="mt-6 mb-3 text-ds-body font-semibold text-fg">{children}</h3>,
                p: ({ children }) => <p className="mb-5 text-ds-body text-fg-secondary">{children}</p>,
                ul: ({ children }) => <ul className="mb-5 list-disc pl-6 space-y-2 text-ds-body text-fg-secondary marker:text-fg-muted">{children}</ul>,
                ol: ({ children }) => <ol className="mb-5 list-decimal pl-6 space-y-2 text-ds-body text-fg-secondary marker:text-fg-muted">{children}</ol>,
                li: ({ children }) => <li className="pl-1">{children}</li>,
                a: ({ href, children }) => {
                    const external = href?.startsWith('http');
                    return (
                        <a
                            href={href}
                            target={external ? '_blank' : undefined}
                            rel={external ? 'noopener noreferrer' : undefined}
                            className="text-fg underline decoration-fg-muted underline-offset-4 hover:decoration-fg break-words"
                        >
                            {children}
                        </a>
                    );
                },
                strong: ({ children }) => <strong className="font-semibold text-fg">{children}</strong>,
                em: ({ children }) => <em className="italic text-fg-secondary">{children}</em>,
                table: ({ children }) => (
                    <div className="mb-6 overflow-x-auto border border-line">
                        <table className="w-full border-collapse text-left text-ds-body text-fg-secondary">{children}</table>
                    </div>
                ),
                thead: ({ children }) => <thead className="bg-surface-raised border-b border-line">{children}</thead>,
                tbody: ({ children }) => <tbody className="divide-y divide-line">{children}</tbody>,
                th: ({ children }) => <th className="py-3 px-4 font-mono text-ds-label font-medium text-fg">{children}</th>,
                td: ({ children }) => <td className="py-3 px-4 align-top">{children}</td>,
                // Sections are already separated by their headings; the markdown's --- rules would double up.
                hr: () => null,
            }}
        >
            {content}
        </ReactMarkdown>
    );
}
