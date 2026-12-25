import { getAllArticles, CATEGORY_LABELS } from '../articles';
import { BEST_OF_COLLECTIONS } from '../bestof/collections';
import { EDITIONS } from '../awards/badges';
import { isOpen } from '../awards/editions';
import type { WrittenPage } from './stats';

/** "Holiday Gift Guide: Best Retro Handheld Under $50 (2026)" is a lot of words for a table. */
const short = (t: string) => t.replace(/^Holiday Gift Guide:\s*/i, '').replace(/\s*\(20\d\d\)$/, '');

/** Everything written for the site: articles (drafts too), buying guides and the awards. Server only: articles are files. */
export function writtenPages(): WrittenPage[] {
    return [
        ...getAllArticles().map((a): WrittenPage => ({
            path: `/news/${a.slug}`, title: short(a.title), kind: 'article', draft: a.draft, date: a.date, edited: a.updated ?? null,
            label: a.category === 'guide' ? 'Article' : CATEGORY_LABELS[a.category],
        })),
        ...BEST_OF_COLLECTIONS.map((c): WrittenPage => ({
            path: `/best/${c.slug}`, title: c.title, kind: 'guide', draft: false, date: null, edited: null, label: 'Buying guide',
        })),
        ...EDITIONS.map((e): WrittenPage => ({
            path: `/awards/${e.year}`, title: `Golden D-Pad Awards ${e.year}`, kind: 'awards', draft: !isOpen(e), date: e.opensAt?.slice(0, 10) ?? null, edited: null, label: 'Awards',
        })),
    ];
}
