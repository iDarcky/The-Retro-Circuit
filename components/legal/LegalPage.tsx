import fs from 'fs';
import path from 'path';
import ArticleToc from '../articles/ArticleToc';
import { Band, Look } from '../look/Look';
import { COLUMN } from '../look/styles';
import LegalMarkdownRenderer, { legalSlug } from './LegalMarkdownRenderer';

/** Terms and Privacy share this frame: the coloured top, a list of the sections beside the text
 *  (folded on phones), then the markdown from content/legal. */
export default function LegalPage({ file, title, page }: { file: string; title: string; page: 'terms' | 'privacy' }) {
    let md = '';
    try {
        md = fs.readFileSync(path.join(process.cwd(), 'content', 'legal', file), 'utf8');
    } catch (err) {
        console.error(`Error reading ${file}:`, err);
        md = 'This page could not be loaded. Please email hello@theretrocircuit.com.';
    }

    // The header shows the title and date, so drop them from the body.
    const updated = md.match(/^\*\*Last updated:\*\*\s*(.+)$/m)?.[1]?.trim();
    const body = md.replace(/^# .*\n/m, '').replace(/^\*\*Last updated:\*\*.*\n/m, '');
    const sections = [...body.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim()).map((text) => ({ id: legalSlug(text), text }));

    return (
        <Look page={page} tone={page === 'terms' ? 'rose' : 'blue'} className="pb-10 lg:pb-16">
            <Band title={title} lead={updated ? `Last updated ${updated}` : undefined} />
            <div className={`${COLUMN} lg:grid lg:grid-cols-[minmax(0,720px)_minmax(0,1fr)] lg:gap-20`}>
                <article className="min-w-0">
                    {sections.length > 0 && <ArticleToc headings={sections} variant="inline" />}
                    <div className="pt-8 lg:pt-14"><LegalMarkdownRenderer content={body} /></div>
                </article>
                {sections.length > 0 && <div className="hidden lg:block pt-[56px]"><ArticleToc headings={sections} variant="side" /></div>}
            </div>
        </Look>
    );
}
