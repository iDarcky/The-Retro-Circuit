import { redirect } from 'next/navigation';
import { createClient } from '../../../lib/supabase/server';
import { fetchConsoleReport } from '../../actions/admin-hub';
import ConsoleReportClient from '../../../components/admin/ConsoleReportClient';
import { AdminPage, AdminTitle, Crumbs } from '../../../components/admin/shell/ui';
import { Panel, StatRow, StatTile } from '../../../components/admin/kit/stats';

/* How far the catalogue is from done, and which consoles people actually visit. */

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Console report | Admin' };

export default async function ConsoleReportPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin') redirect('/');

    const report = await fetchConsoleReport(30);

    return (
        <AdminPage>
            <Crumbs items={[{ label: 'Hub', href: '/admin' }, { label: 'Console report' }]} />
            <AdminTitle sub="Which consoles are done, which shop buttons they have, and which ones people visit.">Console report</AdminTitle>
            {report === null ? (
                <p className="border border-line bg-surface-card p-5 text-ds-label font-normal text-fg-muted">Couldn’t read the report right now.</p>
            ) : (
                <>
                    <StatRow cols={3}>
                        <StatTile label="Done" value={report.done} tone="success"
                            sub={<span className="text-ds-caption text-fg-muted">Published, checked, photo, price and a buy link</span>} />
                        <StatTile label="Published, not done" value={report.notDone}
                            sub={<span className="text-ds-caption text-fg-muted">Something on the list below is missing</span>} />
                        <StatTile label="Drafts" value={report.drafts}
                            sub={<span className="text-ds-caption text-fg-muted">Not on the site yet</span>} />
                    </StatRow>
                    <StatRow cols={2}>
                        <StatTile label="No Amazon button" value={report.noAmazon} tone={report.noAmazon ? 'warning' : 'success'}
                            sub={<span className="text-ds-caption text-fg-muted">Published and still sold</span>} />
                        <StatTile label="No AliExpress button" value={report.noAliExpress} tone={report.noAliExpress ? 'warning' : 'success'}
                            sub={<span className="text-ds-caption text-fg-muted">Published and still sold</span>} />
                    </StatRow>
                    <TopPages report={report} />
                    <ConsoleReportClient rows={report.rows} days={report.days} />
                </>
            )}
        </AdminPage>
    );
}

/** The most visited console and the most visited pages of the whole site. */
function TopPages({ report }: { report: NonNullable<Awaited<ReturnType<typeof fetchConsoleReport>>> }) {
    if (report.topPages === null) {
        return <p className="mt-8 border border-line bg-surface-card p-5 text-ds-label font-normal text-fg-muted">Visits come from GoatCounter, which couldn’t be read right now.</p>;
    }
    const top = report.rows.find(r => (r.views ?? 0) > 0);
    const max = Math.max(1, ...report.topPages.map(p => p.count));
    return (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-4">
            <Panel title="Most visited console">
                {top ? (
                    <>
                        <p className="text-ds-heading font-semibold text-fg">{top.brand ? `${top.brand} ` : ''}{top.name}</p>
                        <p className="mt-1 text-ds-label font-normal text-fg-secondary">
                            <span className="tabular-nums">{top.views}</span> visitors in the last {report.days} days,{' '}
                            <span className="tabular-nums">{top.viewsAllTime}</span> since 22 Nov
                        </p>
                    </>
                ) : <p className="text-ds-label font-normal text-fg-muted">No console visits yet.</p>}
            </Panel>
            <Panel title={`Most visited pages, last ${report.days} days`} action="Whole site">
                <ul>
                    {report.topPages.map(p => (
                        <li key={p.path} className="grid grid-cols-[minmax(0,1fr)_48px] gap-3 items-center py-1.5">
                            <span className="min-w-0">
                                <a href={p.path} target="_blank" rel="noreferrer" className="block truncate text-ds-label font-normal text-fg-secondary hover:text-fg" title={p.path}>
                                    {p.path === '/' ? 'Home' : p.title} <span className="font-mono text-ds-caption text-fg-muted">{p.path}</span>
                                </a>
                                <span className="block h-1.5 mt-1 bg-surface-raised">
                                    <span className="block h-full" style={{ width: `${(p.count / max) * 100}%`, background: 'var(--page)' }} />
                                </span>
                            </span>
                            <span className="text-right font-mono text-ds-caption text-fg tabular-nums">{p.count}</span>
                        </li>
                    ))}
                    {report.topPages.length === 0 && <li className="text-ds-label font-normal text-fg-muted">No visits yet.</li>}
                </ul>
                <p className="mt-3 text-ds-caption text-fg-muted">Visitors counted by GoatCounter. Your own visits from a browser that opened the admin are left out.</p>
            </Panel>
        </div>
    );
}
