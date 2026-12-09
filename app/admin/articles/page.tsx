import { redirect } from 'next/navigation';
import Link from '../../../components/admin/shell/AdminLink';
import { createClient } from '../../../lib/supabase/server';
import { getAllArticles, CATEGORY_LABELS } from '../../../lib/articles';
import { formatArticleDate } from '../../../components/articles/date';
import { AdminPage, AdminTitle, Crumbs } from '../../../components/admin/shell/ui';
import { StatRow, StatTile } from '../../../components/admin/kit/stats';

/* Every article in the repo, drafts included. Drafts never reach the live site: they are
 * filtered out of /news, the article routes and the sitemap on production. Preview opens a
 * draft here in the admin, behind the login. Publishing is a change to the article file
 * (draft: false), so it goes through a pull request like any other change. */

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Articles | Admin' };

export default async function AdminArticlesPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin') redirect('/');

    const articles = getAllArticles();
    const drafts = articles.filter((a) => a.draft).length;

    return (
        <AdminPage>
            <Crumbs items={[{ label: 'Hub', href: '/admin' }, { label: 'Articles' }]} />
            <AdminTitle sub="Drafts are hidden from the live site. To publish one, ask Claude to set it live.">Articles</AdminTitle>
            <StatRow cols={2}>
                <StatTile label="Live" value={articles.length - drafts} tone="success" />
                <StatTile label="Drafts" value={drafts} sub={<span className="text-ds-caption text-fg-muted">Not on the site</span>} />
            </StatRow>
            <div className="mt-6 border border-line overflow-x-auto">
                <table className="w-full text-left text-ds-label font-normal">
                    <thead className="bg-surface-raised text-fg-muted font-mono text-ds-caption">
                        <tr>
                            <th className="px-3 py-2.5 font-normal">Title</th>
                            <th className="px-3 py-2.5 font-normal hidden md:table-cell">Kind</th>
                            <th className="px-3 py-2.5 font-normal hidden md:table-cell">Date</th>
                            <th className="px-3 py-2.5 font-normal">Status</th>
                            <th className="px-3 py-2.5 font-normal" />
                        </tr>
                    </thead>
                    <tbody>
                        {articles.map((a) => (
                            <tr key={a.slug} className="border-t border-line bg-surface-card">
                                <td className="px-3 py-3 text-fg">
                                    {a.title}
                                    <span className="block font-mono text-ds-caption text-fg-muted">{a.readMinutes} min read · {a.consoles.length} consoles</span>
                                </td>
                                <td className="px-3 py-3 text-fg-secondary hidden md:table-cell">{CATEGORY_LABELS[a.category]}</td>
                                <td className="px-3 py-3 text-fg-secondary font-mono text-ds-caption hidden md:table-cell whitespace-nowrap">{formatArticleDate(a.updated || a.date)}</td>
                                <td className="px-3 py-3 whitespace-nowrap">
                                    {a.draft
                                        ? <span className="font-mono text-ds-caption text-status-warning">Draft</span>
                                        : <span className="font-mono text-ds-caption text-status-success">Live</span>}
                                </td>
                                <td className="px-3 py-3 text-right whitespace-nowrap">
                                    {a.draft
                                        ? <Link href={`/admin/preview/articles/${a.slug}`} className="underline underline-offset-2 text-fg-secondary hover:text-fg">Preview</Link>
                                        : <a href={`/news/${a.slug}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 text-fg-secondary hover:text-fg">View</a>}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </AdminPage>
    );
}
