import { notFound, redirect } from 'next/navigation';
import Link from '../../../../../components/admin/shell/AdminLink';
import { createClient } from '../../../../../lib/supabase/server';
import { getAllArticles } from '../../../../../lib/articles';
import { fetchArticleConsoles } from '../../../../../lib/articles/consoles';
import ArticleBody from '../../../../../components/articles/ArticleBody';

/* A draft article as it will read, shown only to a signed-in admin. Drafts are filtered
 * out of the public routes on production, so this is the one place they can be read
 * there. noindex, and dynamic, so nothing here is cached or crawled. */

export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false, follow: false }, title: 'Article preview | Admin' };

type Props = { params: Promise<{ slug: string }> };

export default async function AdminArticlePreview(props: Props) {
    const { slug } = await props.params;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin') redirect('/');

    const article = getAllArticles().find((a) => a.slug === slug);
    if (!article) notFound();
    const consoles = await fetchArticleConsoles(article.consoles);

    return (
        <div data-page="news" className="w-full bg-surface-page min-h-screen text-fg font-sans">
            <div className="bg-page text-black font-mono text-sm text-center py-2 px-4">
                {article.draft ? 'Draft preview: not on the live site.' : 'This article is live.'}{' '}
                <Link href="/admin/articles" className="underline">Back to articles</Link>
            </div>
            <div className="max-w-[760px] mx-auto px-4 md:px-8 pt-10 pb-20">
                <h1 className="font-sans font-bold text-[32px] leading-tight text-fg">{article.title}</h1>
                {article.description && <p className="mt-3 text-ds-body-lg text-fg-secondary">{article.description}</p>}
                <div className="mt-8">
                    <ArticleBody article={article} consoles={consoles} />
                </div>
            </div>
        </div>
    );
}
