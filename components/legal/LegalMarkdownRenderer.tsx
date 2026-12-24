import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { inlineLink } from '../look/styles';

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

/** Long legal text in the site's reading type, with the section number in the page's link colour.
 *  The markdown's own h1 and "Last updated" line are in the band, so they are not drawn here. */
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
                        <h2 id={legalSlug(text)} className="scroll-mt-6 mt-12 first:mt-0 mb-4 flex items-baseline gap-3 text-[26px] lg:text-[28px] leading-[1.2] font-extrabold tracking-[-0.01em] text-balance">
                            {m ? (
                                <>
                                    <span className="text-link tabular-nums">{m[1]}.</span>
                                    <span>{m[2]}</span>
                                </>
                            ) : children}
                        </h2>
                    );
                },
                h3: ({ children }) => <h3 className="mt-7 mb-3 text-[21px] leading-[1.3] font-bold">{children}</h3>,
                p: ({ children }) => <p className="mb-5">{children}</p>,
                ul: ({ children }) => <ul className="mb-5 list-[square] pl-6 space-y-2.5 marker:text-link">{children}</ul>,
                ol: ({ children }) => <ol className="mb-5 list-decimal pl-7 space-y-2.5 marker:text-link">{children}</ol>,
                li: ({ children }) => <li className="pl-1">{children}</li>,
                a: ({ href, children }) => {
                    const external = href?.startsWith('http');
                    return (
                        <a
                            href={href}
                            target={external ? '_blank' : undefined}
                            rel={external ? 'noopener noreferrer' : undefined}
                            className={`${inlineLink} break-words`}
                        >
                            {children}
                        </a>
                    );
                },
                strong: ({ children }) => <strong className="font-bold">{children}</strong>,
                em: ({ children }) => <em className="italic">{children}</em>,
                table: ({ children }) => (
                    <div className="mb-6 overflow-x-auto border border-line">
                        <table className="w-full border-collapse text-left text-[16px] sm:text-[18px] leading-[1.45]">{children}</table>
                    </div>
                ),
                thead: ({ children }) => <thead className="border-b border-line">{children}</thead>,
                tbody: ({ children }) => <tbody className="divide-y divide-line">{children}</tbody>,
                th: ({ children }) => <th className="py-3 px-2.5 sm:px-4 font-normal text-[16px] sm:text-[17px] text-fg-secondary">{children}</th>,
                td: ({ children }) => <td className="py-3 px-2.5 sm:px-4 align-top">{children}</td>,
                // Sections are already separated by their headings; the markdown's --- rules would double up.
                hr: () => null,
            }}
        >
            {content}
        </ReactMarkdown>
    );
}
