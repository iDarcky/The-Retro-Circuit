import { redirect } from 'next/navigation';
import { createClient } from '../../../lib/supabase/server';
import { fetchInsights, type Count } from '../../actions/insights';
import { AdminPage, AdminTitle, Crumbs } from '../../../components/admin/shell/ui';
import { Panel, StatRow, StatTile } from '../../../components/admin/kit/stats';

/* What people type, pick and can't find, from the site_events log (owner, 2026-12-06). */

export const dynamic = 'force-dynamic';
export const metadata = { title: 'What people look for | Admin' };

function List({ rows, empty, extra }: { rows: Count[]; empty: string; extra?: boolean }) {
    if (rows.length === 0) return <p className="text-ds-label font-normal text-fg-muted">{empty}</p>;
    return (
        <ol className="divide-y divide-line">
            {rows.map((r) => (
                <li key={r.label} className="flex items-baseline justify-between gap-4 py-2">
                    <span className="min-w-0">
                        <span className="block text-ds-body text-fg break-words">{r.label}</span>
                        {extra && r.extra && <span className="block font-mono text-ds-caption text-fg-muted truncate">{r.extra}</span>}
                    </span>
                    <span className="shrink-0 font-mono text-ds-label text-fg-secondary tabular-nums">{r.n}</span>
                </li>
            ))}
        </ol>
    );
}

export default async function InsightsPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin') redirect('/');

    const d = await fetchInsights(30);

    return (
        <AdminPage>
            <Crumbs items={[{ label: 'Hub', href: '/admin' }, { label: 'What people look for' }]} />
            <AdminTitle sub="What visitors type into search, pick in the Finder and VS, and can't find. Last 30 days, live site only.">What people look for</AdminTitle>
            {d === null ? (
                <p className="border border-line bg-surface-card p-5 text-ds-label font-normal text-fg-muted">Couldn’t read the log right now.</p>
            ) : (
                <>
                    <StatRow cols={4}>
                        <StatTile label="Searches" value={d.searches} />
                        <StatTile label="Searches with no results" value={d.noResults.reduce((a, r) => a + r.n, 0)} tone={d.noResults.length ? 'warning' : undefined} />
                        <StatTile label="Finder runs finished" value={d.finderResults}
                            sub={<span className="text-ds-caption text-fg-muted">{d.finderNoMatch} found no match</span>} />
                        <StatTile label="VS pairs picked" value={d.vsPairs.reduce((a, r) => a + r.n, 0)} />
                    </StatRow>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
                        <Panel title="Searches that found nothing">
                            <p className="mb-3 text-ds-caption text-fg-muted">The best list for which console to add next.</p>
                            <List rows={d.noResults} empty="None yet." />
                        </Panel>
                        <Panel title="Top searches">
                            <List rows={d.topSearches} extra empty="None yet." />
                        </Panel>

                        <Panel title="Finder, question by question">
                            <p className="mb-3 text-ds-caption text-fg-muted">How many people answered each question. A big drop means people quit there.</p>
                            <ol className="divide-y divide-line">
                                {d.finderSteps.map((s) => (
                                    <li key={s.step} className="flex items-baseline justify-between gap-4 py-2">
                                        <span className="min-w-0">
                                            <span className="block text-ds-body text-fg">{s.step}. {s.question}</span>
                                            {s.top && <span className="block font-mono text-ds-caption text-fg-muted">Most picked: {s.top}</span>}
                                        </span>
                                        <span className="shrink-0 font-mono text-ds-label text-fg-secondary tabular-nums">{s.answers}</span>
                                    </li>
                                ))}
                            </ol>
                        </Panel>
                        <Panel title="Finder results people act on">
                            <p className="mb-3 text-ds-caption text-fg-muted">page = full specs, buy = shop button, vs = compare.</p>
                            <List rows={d.finderPicks} empty="None yet." />
                        </Panel>

                        <Panel title="VS pairs people pick">
                            <List rows={d.vsPairs} empty="None yet." />
                        </Panel>
                        <Panel title="Pages that don't exist">
                            <p className="mb-3 text-ds-caption text-fg-muted">Addresses people tried. Bot probes (.php, wp-admin and so on) are left out.</p>
                            <List rows={d.notFound} extra empty="None yet." />
                        </Panel>

                        <Panel title="Buy clicks, what came before">
                            <p className="mb-3 text-ds-caption text-fg-muted">The last tool used in the same tab before a shop click. Counted from 6 Dec 2026.</p>
                            <List rows={d.via} empty="None yet." />
                        </Panel>
                    </div>
                </>
            )}
        </AdminPage>
    );
}
