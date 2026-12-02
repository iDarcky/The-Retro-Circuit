'use client';

import { useMemo, useRef, useState, useTransition, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { markConsoleReleased, type AdminDashboard } from '../../app/actions/dashboard';
import type { HubExtras } from '../../app/actions/admin-hub';
import HubClicks from './HubClicks';
import { AdminPage, AdminTitle, StatusChip, adminInputClass, mainBtn, outlineBtn } from './shell/ui';

/**
 * The admin home. Three columns answer the three questions you open it with: what needs
 * me (to do), what earned (buy clicks) and who came (visitors). Under them, the consoles
 * you touched last, so picking up yesterday's work is one click.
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

function Change({ now, before }: { now: number; before: number }) {
    if (!before) return null;
    const pct = Math.round(((now - before) / before) * 100);
    if (pct === 0) return <span className="text-ds-caption text-fg-muted">same as last week</span>;
    return (
        <span className={`text-ds-caption ${pct > 0 ? 'text-status-success' : 'text-status-error'}`}>
            {pct > 0 ? '▲' : '▼'} {Math.abs(pct)}% vs last week
        </span>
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

const SHOP_COLOURS: Record<string, string> = { Amazon: '#ff9900', AliExpress: '#e62e04' };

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
    const shopTotal = clicks?.byShop.reduce((a, s) => a + s.count, 0) ?? 0;

    return (
        <AdminPage>
            <AdminTitle sub="What needs you, what earned money and who visited.">Hub</AdminTitle>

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

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-5">
                {/* To do */}
                <section className="border border-line bg-surface-card p-5">
                    <h2 className="text-ds-body font-semibold mb-2">To do</h2>
                    <TodoRow n={extras.uncheckedPublished} title="Consoles to check" sub="Published, never marked as checked" href="/admin/consoles?status=PUBLISHED&gap=UNCHECKED" />
                    <TodoRow n={extras.newReports} title="New visitor reports" sub="From the “Suggest a fix” form" href="/admin/reports" />
                    <TodoRow n={gaps.READY} title="Ready to publish" sub="Drafts with photo, variant and price" href="/admin/consoles?status=DRAFT&gap=READY" />
                    <TodoRow n={gaps.NO_IMAGE} title="Drafts missing a photo" sub="The main thing blocking publishing" href="/admin/consoles?status=DRAFT&gap=NO_IMAGE" />
                    <TodoRow n={gaps.RELEASE_PASSED} title="Release date passed" sub="Still marked upcoming" href="#release-passed" />
                </section>

                {/* Money */}
                <section className="border border-line bg-surface-card p-5">
                    <div className="flex items-center justify-between mb-2">
                        <h2 className="text-ds-body font-semibold">Money</h2>
                        <a href="#hub-clicks" className="text-ds-caption text-fg-secondary hover:text-fg">Details ↓</a>
                    </div>
                    {clicks === null ? (
                        <p className="text-ds-label font-normal text-fg-muted">Couldn’t read the click counter right now.</p>
                    ) : (
                        <>
                            <div className="flex items-baseline gap-3">
                                <span className="text-ds-number tabular-nums">{clicks.week}</span>
                                <Change now={clicks.week} before={clicks.previousWeek} />
                            </div>
                            <p className="text-ds-caption text-fg-muted">Buy clicks, last 7 days</p>
                            {shopTotal > 0 ? (
                                <>
                                    <div className="flex h-2 mt-4" aria-hidden="true">
                                        {clicks.byShop.map(s => (
                                            <span key={s.host} style={{ width: `${(s.count / shopTotal) * 100}%`, background: SHOP_COLOURS[s.host] ?? '#a1a1aa' }} />
                                        ))}
                                    </div>
                                    <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-ds-caption text-fg-secondary">
                                        {clicks.byShop.map(s => (
                                            <span key={s.host} className="flex items-center gap-1.5">
                                                <span className="w-2 h-2" style={{ background: SHOP_COLOURS[s.host] ?? '#a1a1aa' }} aria-hidden="true" />
                                                {s.host} {s.count}
                                            </span>
                                        ))}
                                    </p>
                                    <p className="mt-4 text-ds-caption text-fg-muted">Pages the clicks came from</p>
                                    <Bars rows={clicks.topPages.map(p => ({ label: p.path, count: p.count }))} color="var(--page)" />
                                </>
                            ) : (
                                <p className="mt-4 text-ds-label font-normal text-fg-muted">No buy clicks yet this week. Each click is saved with the page it came from and the shop it went to, so the split shows up here as soon as there are some.</p>
                            )}
                        </>
                    )}
                </section>

                {/* Traffic */}
                <section className="border border-line bg-surface-card p-5">
                    <div className="flex items-center justify-between mb-2">
                        <h2 className="text-ds-body font-semibold">Traffic</h2>
                        <a href="https://theretrocircuit.goatcounter.com" target="_blank" rel="noreferrer" className="text-ds-caption text-fg-secondary hover:text-fg">GoatCounter ↗</a>
                    </div>
                    {traffic === null ? (
                        <p className="text-ds-label font-normal text-fg-muted">
                            Visitor numbers need a GoatCounter API key. Create one in GoatCounter (Settings → API, read only)
                            and add it in Vercel as <code className="font-mono text-fg-secondary">GOATCOUNTER_API_TOKEN</code>.
                        </p>
                    ) : (
                        <>
                            <div className="flex items-baseline gap-3">
                                <span className="text-ds-number tabular-nums">{traffic.week.toLocaleString('en-US')}</span>
                                <Change now={traffic.week} before={traffic.previousWeek} />
                            </div>
                            <p className="text-ds-caption text-fg-muted">Visits, last 7 days{traffic.excluded ? `, ${traffic.excluded} from Romania left out` : ''}</p>
                            {traffic.daily.length > 0 && (() => {
                                const max = Math.max(1, ...traffic.daily.map(d => d.count));
                                return (
                                    <div className="flex items-end gap-1 h-12 mt-4" aria-hidden="true">
                                        {traffic.daily.map(d => (
                                            <span key={d.day} className="flex-1 bg-page opacity-75" style={{ height: `${Math.max(4, (d.count / max) * 100)}%` }} title={`${d.day}: ${d.count}`} />
                                        ))}
                                    </div>
                                );
                            })()}
                            <p className="mt-4 text-ds-caption text-fg-muted">Top pages</p>
                            <Bars rows={traffic.topPages.map(p => ({ label: p.path, count: p.count }))} color="#22d3ee" />
                        </>
                    )}
                </section>
            </div>

            {clicks && <HubClicks clicks={clicks} />}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
                <section className="lg:col-span-2 border border-line bg-surface-card p-5">
                    <div className="flex items-center justify-between mb-2">
                        <h2 className="text-ds-body font-semibold">Pick up where you left off</h2>
                        <Link href="/admin/consoles?sort=UPDATED" className="text-ds-caption text-fg-secondary hover:text-fg">All consoles →</Link>
                    </div>
                    {extras.recent.map(r => (
                        <Link key={r.id} href={`/admin/consoles/${r.slug}`} className="group flex items-center gap-3 py-2.5 border-t border-line first:border-t-0">
                            <span className="w-10 h-10 shrink-0 border border-line bg-surface-raised overflow-hidden">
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
                </section>

                <div className="flex flex-col gap-4">
                    <section className="border border-line bg-surface-card p-5">
                        <h2 className="text-ds-body font-semibold mb-2">Catalogue</h2>
                        <TodoRow n={totals.published} title="Published" sub="Consoles live on the site" href="/admin/consoles?status=PUBLISHED" />
                        <TodoRow n={totals.draft} title="Drafts" sub="Not on the site yet" href="/admin/consoles?status=DRAFT" />
                        <TodoRow n={extras.brands} title="Brands" sub="All makers" href="/admin/fabricators" />
                    </section>

                    <section id="release-passed" className="border border-line bg-surface-card p-5 scroll-mt-24">
                        <h2 className="text-ds-body font-semibold mb-2">Release date passed</h2>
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
                    </section>
                </div>
            </div>
        </AdminPage>
    );
}
