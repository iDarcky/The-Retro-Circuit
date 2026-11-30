import fs from 'fs';
import path from 'path';
import { PageHeader } from '../ds';
import LegalMarkdownRenderer, { legalSlug } from './LegalMarkdownRenderer';

/** Terms and Privacy share this frame: page header, a contents list (sticky on desktop,
 *  folded on phones), then the markdown from content/legal. */
export default function LegalPage({ file, lead, accent, page }: { file: string; lead: string; accent: string; page: "terms" | "privacy" }) {
    let md = '';
    try {
        md = fs.readFileSync(path.join(process.cwd(), 'content', 'legal', file), 'utf8');
    } catch (err) {
        console.error(`Error reading ${file}:`, err);
        md = 'This page could not be loaded. Please email contact@theretrocircuit.com.';
    }

    // The header shows the title and date, so drop them from the body.
    const updated = md.match(/^\*\*Last updated:\*\*\s*(.+)$/m)?.[1]?.trim();
    const body = md.replace(/^# .*\n/m, '').replace(/^\*\*Last updated:\*\*.*\n/m, '');
    const sections = [...body.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());

    const contents = (
        <ol className="m-0 p-0 list-none">
            {sections.map((s) => {
                const [, num, title] = s.match(/^(\d+)\.\s*(.*)$/) ?? [null, '', s];
                return (
                    <li key={s}>
                        <a
                            href={`#${legalSlug(s)}`}
                            className="flex gap-3 py-1.5 font-mono text-ds-label text-fg-muted hover:text-fg transition-colors"
                        >
                            <span className="tabular-nums w-5 shrink-0">{num}</span>
                            <span>{title}</span>
                        </a>
                    </li>
                );
            })}
        </ol>
    );

    return (
        <main data-page={page} className="bg-surface-page min-h-screen text-fg font-sans pb-24">
            <div className="max-w-[1064px] mx-auto px-4 md:px-8">
                <PageHeader
                    lead={lead}
                    accent={accent}
                    subtitle={updated ? `Last updated ${updated}` : undefined}
                />

                <div className="border-t border-line pt-8 md:pt-10 grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-8 lg:gap-16 items-start">
                    {sections.length > 0 && (
                        <>
                            <details className="lg:hidden border border-line bg-surface-card group">
                                <summary className="cursor-pointer list-none px-4 py-3 font-mono text-ds-label text-fg flex items-center justify-between">
                                    Contents
                                    <span aria-hidden="true" className="text-fg-muted group-open:rotate-45 transition-transform">+</span>
                                </summary>
                                <nav aria-label="Contents" className="border-t border-line px-4 py-2">{contents}</nav>
                            </details>
                            <nav aria-label="Contents" className="hidden lg:block sticky top-24">
                                <div className="mb-3 font-mono text-ds-label text-fg">Contents</div>
                                {contents}
                            </nav>
                        </>
                    )}
                    <article className="min-w-0 max-w-[68ch]">
                        <LegalMarkdownRenderer content={body} />
                    </article>
                </div>
            </div>
        </main>
    );
}
