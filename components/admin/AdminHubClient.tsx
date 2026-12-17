'use client';

import { useMemo, useRef, useState, useTransition, useEffect } from 'react';
import Link from './shell/AdminLink';
import { useRouter } from 'next/navigation';
import { markConsoleReleased, type AdminDashboard } from '../../app/actions/dashboard';
import type { HubExtras } from '../../app/actions/admin-hub';
import { DailyClicks, ShopLegend } from './HubClicks';
import { StatRow, StatTile, Change as Delta, Spark, Panel } from './kit/stats';
import { AdminPage, AdminTitle, StatusChip, adminInputClass, mainBtn, outlineBtn } from './shell/ui';

/**
 * The admin home, laid out as a dashboard: four headline numbers, the 30-day buy click
 * chart beside the to-do list, then recent work, top consoles, traffic and releases.
 *
 * Every number is a link into the list it counts, already filtered.
 */

type JumpItem = { kind: 'console' | 'brand'; name: string; slug: string; status?: string | null };

function TodoRow({ n, title, sub, href }: { n: number; title: string; sub: string; href: string }) {
    return (
        <Link href={href} className="group flex items-center gap-4 py-3 border-t border-line first:border-t-0">
            <span className={`w-16 shrink-0 text-right text-[26px] font-bold tabular-nums ${n > 0 ? 'text-fg' : 'text-fg-muted'}`}>{n}</span>
            <span className="min-w-0">
                <span className="block text-ds-body font-medium text-fg group-hover:text-page-2">{title}</span>
                <span className="block text-ds-caption text-fg-muted">{sub}</span>
            </span>
            <span className="ml-auto text-fg-muted group-hover:text-fg" aria-hidden="true">→</span>
        </Link>
    );
}

function Bars({ rows, color }: { rows: { label: string; count: number }[]; color: string }) {
    const max = Math.max(1, ...rows.map(r => r.count));
    return (
        <ul className="mt-2">
            {rows.map(r => (
                <li key={r.label} className="grid grid-cols-[minmax(0,1fr)_44px] gap-3 items-center py-1.5">
                    <span className="min-w-0">
                        <span className="block truncate font-mono text-ds-caption text-fg-secondary" title={r.label}>{r.label}</span>
                        <span className="block h-1.5 mt-1 bg-surface-raised">
                            <span className="block h-full" style={{ width: `${(r.count / max) * 100}%`, background: color }} />
                        </span>
                    </span>
                    <span className="text-right font-mono text-ds-caption text-fg tabular-nums">{r.count}</span>
                </li>
            ))}
        </ul>
    );
}

export default function AdminHubClient({ data, extras, jump }: { data: AdminDashboard; extras: HubExtras; jump: JumpItem[] }) {
    const router = useRouter();
    const { totals, gaps, releasePassed } = data;
    const [pending, start] = useTransition();
    const [busyId, setBusyId] = useState<string | null>(null);

    const release = (id: string) => {
        setBusyId(id);
        start(async () => {
            await markConsoleReleased(id);
            router.refresh();
        });
    };

    /* Jump to any console or brand. ⌘K / Ctrl+K focuses it. */
    const [q, setQ] = useState('');
    const [active, setActive] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); inputRef.current?.focus(); }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);
    const results = useMemo(() => {
        const s = q.trim().toLowerCase().replace(/\s+/g, '');
        if (!s) return [];
        return jump.filter(j => j.name.toLowerCase().replace(/\s+/g, '').includes(s) || j.slug.includes(s)).slice(0, 8);
    }, [q, jump]);
    const hrefOf = (j: JumpItem) => (j.kind === 'console' ? `/admin/consoles/${j.slug}` : `/admin/fabricators/${j.slug}`);

    const clicks = extras.clicks;
    const traffic = extras.traffic;
    const perDay = clicks ? clicks.daily.map(d => Object.values(d.byShop).reduce((a, b) => a + b, 0)) : [];
    const todoTotal = extras.newReports + extras.uncheckedPublished + gaps.READY + gaps.RELEASE_PASSED;

    return (
        <AdminPage>
            <AdminTitle sub="What needs you, what earned and who visited.">Hub</AdminTitle>

            <div className="flex flex-wrap gap-3 items-start">
                <div className="relative flex-1 min-w-[260px]">
                    <label htmlFor="hub-jump" className="sr-only">Jump to a console or brand</label>
                    <input
                        id="hub-jump"
                        ref={inputRef}
                        value={q}
                        onChange={e => { setQ(e.target.value); setActive(0); }}
                        onKeyDown={e => {
                            if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, results.length - 1)); }
                            if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)); }
                            if (e.key === 'Enter' && results[active]) router.push(hrefOf(results[active]));
                            if (e.key === 'Escape') setQ('');
                        }}
                        placeholder="Jump to any console or brand…  (⌘K)"
                        className={`${adminInputClass} h-11`}
                        autoComplete="off"
                    />
                    {results.length > 0 && (
                        <ul className="absolute z-30 left-0 right-0 top-full border border-line-strong border-t-0 bg-surface-raised" role="listbox">
                            {results.map((r, i) => (
                                <li key={r.kind + r.slug} role="option" aria-selected={i === active}>
                                    <Link href={hrefOf(r)} className={`flex items-center gap-3 px-3 h-10 ${i === active ? 'bg-surface-card text-fg' : 'text-fg-secondary'} hover:bg-surface-card hover:text-fg`}>
                                        <span className="truncate">{r.name}</span>
                                        <span className="ml-auto text-ds-caption text-fg-muted">{r.kind === 'brand' ? 'Brand' : (r.status || 'draft')}</span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
                <Link href="/admin/consoles?new=1" className={mainBtn}>+ New console</Link>
                <Link href="/admin/fabricators?new=1" className={outlineBtn}>+ New brand</Link>
            </div>

            {/* The numbers that matter, at a glance. */}
            <div className="mt-5">
                <StatRow>
                    <StatTile label="Buy clicks, 7 days" href="/admin/insights"
                        value={clicks ? clicks.week : '-'}
                        sub={clicks ? <Delta now={clicks.week} before={clicks.previousWeek} /> : <span className="text-ds-caption text-fg-muted">Counter unavailable</span>}
                        foot={clicks && <Spark values={perDay.slice(-14)} label="Buy clicks per day, last 14 days" />} />
                    <StatTile label="Visits, 7 days" href={traffic ? undefined : '#traffic'}
                        value={traffic ? traffic.week.toLocaleString('en-US') : '-'}
                        tone={traffic ? undefined : 'muted'}
                        sub={traffic ? <Delta now={traffic.week} before={traffic.previousWeek} /> : <span className="text-ds-caption text-fg-muted">Needs the GoatCounter key</span>}
                        foot={traffic && traffic.daily.length > 0 && <Spark values={traffic.daily.map(d => d.count)} colour="#22d3ee" label="Visits per day" />} />
                    <StatTile label="Published consoles" href="/admin/report" value={totals.published}
                        sub={<span className="text-ds-caption text-fg-muted">{totals.draft} drafts, {extras.brands} brands</span>}
                        foot={<span className="block h-1.5 bg-surface-raised"><span className="block h-full bg-status-success" style={{ width: `${(totals.published / Math.max(1, totals.published + totals.draft)) * 100}%` }} /></span>} />
                    <StatTile label="Waiting on you" href="#todo"
                        value={todoTotal} tone={todoTotal > 0 ? 'warning' : 'success'}
                        sub={<span className="text-ds-caption text-fg-muted">{extras.newReports} report{extras.newReports === 1 ? '' : 's'}, {extras.uncheckedPublished} to check, {gaps.READY} ready to publish</span>} />
                </StatRow>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
                <Panel title="Buy clicks, last 30 days" className="lg:col-span-2"
                    action={<Link href="/admin/insights" className="hover:text-fg">All buy clicks →</Link>}>
                    {clicks === null ? (
                        <p className="text-ds-label font-normal text-fg-muted">Couldn’t read the click counter right now.</p>
                    ) : (
                        <>
                            <div className="flex flex-wrap items-baseline justify-between gap-3 mb-4">
                                <span className="text-ds-label font-normal text-fg-secondary"><span className="text-fg font-semibold tabular-nums">{clicks.monthTotal}</span> clicks to shops</span>
                                <ShopLegend clicks={clicks} />
                            </div>
                            <DailyClicks clicks={clicks} height="h-56" hrefFor={d => `/admin/insights?day=${d}`} />
                        </>
                    )}
                </Panel>

                <Panel title="To do" id="todo">
                    <TodoRow n={extras.newReports} title="New visitor reports" sub="From the “Suggest a fix” form" href="/admin/reports" />
                    <TodoRow n={extras.uncheckedPublished} title="Consoles to check" sub="Published, never marked as checked" href="/admin/consoles?status=PUBLISHED&gap=UNCHECKED" />
                    <TodoRow n={gaps.READY} title="Ready to publish" sub="Drafts with photo, variant and price" href="/admin/consoles?status=DRAFT&gap=READY" />
                    <TodoRow n={gaps.NO_IMAGE} title="Drafts missing a photo" sub="The main thing blocking publishing" href="/admin/consoles?status=DRAFT&gap=NO_IMAGE" />
                    <TodoRow n={gaps.RELEASE_PASSED} title="Release date passed" sub="Still marked upcoming" href="#release-passed" />
                </Panel>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
                <Panel title="Pick up where you left off" className="lg:col-span-2"
                    action={<Link href="/admin/consoles?sort=UPDATED" className="hover:text-fg">All consoles →</Link>}>
                    <div className="-my-2.5">
                        {extras.recent.map(r => (
                            <Link key={r.id} href={`/admin/consoles/${r.slug}`} className="group flex items-center gap-3 py-2.5 border-t border-line first:border-t-0">
                                <span className="w-10 h-10 shrink-0 border border-line bg-surface-raised overflow-hidden">
                                    {/* eslint-disable-next-line @next/next/no-img-element -- 40px admin thumbnail, no need to spend image-optimisation quota */}
                                    {r.image_url && <img src={r.image_url} alt="" className="w-full h-full object-contain" loading="lazy" />}
                                </span>
                                <span className="min-w-0">
                                    <span className="block truncate text-ds-body text-fg group-hover:text-page-2">{r.name}</span>
                                    <span className="block text-ds-caption text-fg-muted">
                                        {r.updated_at ? `Edited ${new Date(r.updated_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : 'Never edited'}
                                        {r.checked_at ? ' · checked' : ''}
                                    </span>
                                </span>
                                <span className="ml-auto"><StatusChip status={r.status} /></span>
                            </Link>
                        ))}
                    </div>
                </Panel>

                <Panel title="Most clicked consoles" action={<Link href="/admin/insights" className="hover:text-fg">Details →</Link>}>
                    {!clicks || clicks.byConsole.length === 0 ? (
                        <p className="text-ds-label font-normal text-fg-muted">No clicks in the last 30 days.</p>
                    ) : (
                        <Bars rows={clicks.byConsole.slice(0, 6).map(c => ({ label: c.name, count: c.total }))} color="var(--page)" />
                    )}
                </Panel>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
                <Panel title="Traffic" id="traffic" className="lg:col-span-2"
                    action={<a href="https://theretrocircuit.goatcounter.com" target="_blank" rel="noreferrer" className="hover:text-fg">GoatCounter ↗</a>}>
                    {traffic === null ? (
                        <p className="text-ds-label font-normal text-fg-muted max-w-[70ch]">
                            Visitor numbers need a GoatCounter API key. Create one in GoatCounter (Settings, then API, read only)
                            and add it in Vercel as <code className="font-mono text-fg-secondary">GOATCOUNTER_API_TOKEN</code>.
                        </p>
                    ) : (
                        <>
                            <p className="text-ds-caption text-fg-muted">Top pages, last 7 days{traffic.excluded ? `, ${traffic.excluded} visits from Romania left out` : ''}</p>
                            <Bars rows={traffic.topPages.map(p => ({ label: p.path, count: p.count }))} color="#22d3ee" />
                        </>
                    )}
                </Panel>

                <Panel title="Release date passed" id="release-passed">
                    {releasePassed.length === 0 ? (
                        <p className="text-ds-label font-normal text-fg-muted">No console marked upcoming has shipped yet.</p>
                    ) : releasePassed.map(r => (
                        <div key={r.id} className="flex items-center gap-3 py-2 border-t border-line first:border-t-0">
                            <Link href={`/admin/consoles/${r.slug}`} className="min-w-0 truncate text-ds-label font-normal text-fg hover:text-page-2">{r.name}</Link>
                            <button type="button" onClick={() => release(r.id)} disabled={pending && busyId === r.id} className={`${outlineBtn} ml-auto h-8 px-3`}>
                                {pending && busyId === r.id ? 'Saving…' : 'Mark released'}
                            </button>
                        </div>
                    ))}
                </Panel>
            </div>
        </AdminPage>
    );
}
