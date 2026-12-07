import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '../../../lib/supabase/server';
import { countUntaggedAliExpressLinks, fetchAsinWorklist, fetchBuyLinkWorklist, fetchLinkReview } from '../../actions/commerce';
import { aliexpressApiReady } from '../../../lib/aliexpress';
import TagAliExpressButton from '../../../components/admin/TagAliExpressButton';
import { fetchBuyClicks } from '../../actions/admin-hub';
import RevenueClient from '../../../components/admin/RevenueClient';
import HubClicks from '../../../components/admin/HubClicks';
import { AdminPage, AdminTitle, Crumbs } from '../../../components/admin/shell/ui';
import { StatRow, StatTile, Change, Spark } from '../../../components/admin/kit/stats';

/* Buy clicks first (what the site earns from), then the link queues that decide whether
 * a published console can be bought at all. Per-console links are edited in that
 * console's editor; these are the catalogue-wide sweeps. */

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Buy clicks | Admin' };

export default async function RevenueAdminPage({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
    const { day } = await searchParams;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin') redirect('/');

    const [clicks, asinRows, buyLinkRows, linkReview, untaggedAli] = await Promise.all([
        fetchBuyClicks(),
        fetchAsinWorklist(),
        fetchBuyLinkWorklist(),
        fetchLinkReview(),
        countUntaggedAliExpressLinks(),
    ]);
    const noPath = buyLinkRows.filter(r => r.status === 'published' && !r.has_asin && r.vendor_count === 0).length;
    const perDay = clicks ? clicks.daily.map(d => Object.values(d.byShop).reduce((a, b) => a + b, 0)) : [];
    const topShop = clicks?.byShop[0];
    const topConsole = clicks?.byConsole.find(c => c.slug);

    return (
        <AdminPage>
            <Crumbs items={[{ label: 'Hub', href: '/admin' }, { label: 'Buy clicks' }]} />
            <AdminTitle sub="Visitors leaving for a shop, and the links that make that possible.">Buy clicks</AdminTitle>

            {clicks === null ? (
                <p className="border border-line bg-surface-card p-5 text-ds-label font-normal text-fg-muted">Couldn’t read the click counter right now.</p>
            ) : (
                <>
                    <StatRow>
                        <StatTile label="Last 7 days" value={clicks.week} sub={<Change now={clicks.week} before={clicks.previousWeek} />}
                            foot={<Spark values={perDay.slice(-14)} label="Buy clicks per day, last 14 days" />} />
                        <StatTile label="Last 30 days" value={clicks.monthTotal}
                            sub={<span className="text-ds-caption text-fg-muted">{(clicks.monthTotal / 30).toFixed(1)} a day on average</span>} />
                        <StatTile label="Top shop this week" value={topShop ? topShop.count : 0}
                            sub={<span className="text-ds-caption text-fg-secondary">{topShop ? topShop.host : 'No clicks yet'}</span>} />
                        <StatTile label="Most clicked console" value={topConsole ? topConsole.total : 0}
                            href={topConsole ? `/admin/consoles/${topConsole.slug}` : undefined}
                            sub={<span className="text-ds-caption text-fg-secondary truncate block">{topConsole ? topConsole.name : 'No clicks yet'}</span>} />
                    </StatRow>
                    <HubClicks clicks={clicks} initialDay={typeof day === 'string' ? day : null} />
                </>
            )}

            <h2 className="mt-10 mb-1 font-pixel text-ds-title">Fix buy links<span className="ds-cursor text-page">_</span></h2>
            <p className="mb-4 text-ds-label font-normal text-fg-secondary max-w-[70ch]">
                {noPath > 0 ? `${noPath} published console${noPath === 1 ? ' has' : 's have'} no buy path. ` : ''}
                Paste plain product links. Affiliate tags are added by the site, so a pasted tag is rejected.
            </p>
            <TagAliExpressButton untagged={untaggedAli} ready={aliexpressApiReady()} />
            {/* useSearchParams needs a Suspense boundary on a statically-analysed route. */}
            <Suspense fallback={<div className="text-ds-label text-fg-muted">Loading…</div>}>
                <RevenueClient asinRows={asinRows} buyLinkRows={buyLinkRows} linkReview={linkReview} />
            </Suspense>
        </AdminPage>
    );
}
