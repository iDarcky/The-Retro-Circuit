import { redirect } from 'next/navigation';
import { createClient } from '../../../lib/supabase/server';
import { fetchBuyClicks } from '../../actions/admin-hub';
import HubClicks from '../../../components/admin/HubClicks';
import { AdminPage, AdminTitle, Crumbs } from '../../../components/admin/shell/ui';
import { StatRow, StatTile, Change, Spark } from '../../../components/admin/kit/stats';

/* Buy clicks dashboard: what visitors click and where they go. Shop links themselves are
 * added and approved in each console's editor (AliExpress links are tagged there). */

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Buy clicks | Admin' };

export default async function RevenueAdminPage({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
    const { day } = await searchParams;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin') redirect('/');

    const clicks = await fetchBuyClicks();
    const perDay = clicks ? clicks.daily.map(d => Object.values(d.byShop).reduce((a, b) => a + b, 0)) : [];
    const topShop = clicks?.byShop[0];
    const topConsole = clicks?.byConsole.find(c => c.slug);

    return (
        <AdminPage>
            <Crumbs items={[{ label: 'Hub', href: '/admin' }, { label: 'Buy clicks' }]} />
            <AdminTitle sub="Visitors leaving for a shop.">Buy clicks</AdminTitle>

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

        </AdminPage>
    );
}
