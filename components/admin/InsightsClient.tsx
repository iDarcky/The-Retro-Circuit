'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type { InsightExtras } from '../../app/actions/admin-stats';
import { popularConsoles, type AdminStats, type CatalogueRow } from '../../lib/admin/stats';
import { AdminTitle, Crumbs } from './shell/ui';
import { RangeChips, RangeNote, useDates, type RangeStart } from './kit/range';
import TrafficNote from './kit/traffic';
import OverviewTab from './insights/OverviewTab';
import ConsolesTab from './insights/ConsolesTab';
import type { TabProps } from './insights/shared';

const ArticlesTab = dynamic(() => import('./insights/ArticlesTab'));
const MoneyTab = dynamic(() => import('./insights/MoneyTab'));
const WantTab = dynamic(() => import('./insights/WantTab'));
const GoogleTab = dynamic(() => import('./insights/GoogleTab'));

const TABS = [['overview', 'Overview'], ['consoles', 'Consoles'], ['articles', 'Articles'], ['money', 'Money'], ['want', 'What people want'], ['google', 'Google']] as const;
type Tab = typeof TABS[number][0];

/**
 * Insights in tabs (owner, 2026-12-25): who visits, what they read, what they buy and what they
 * can't find. Every box is counted here from the rows the server sent, so switching dates, tabs
 * or one day of a chart narrows everything at once.
 */
export default function InsightsClient({ stats, extras, consoles, start }: {
    stats: AdminStats; extras: InsightExtras; consoles: CatalogueRow[]; start: RangeStart & { tab?: string; page?: string };
}) {
    // A day from the hub's old link (?day=...) belongs to the last 30 days.
    const dates = useDates(stats.today, start.day && !start.range ? { ...start, range: '30' } : start);
    // Each tile inside a tab links to ?tab=..., which arrives as a new `start`.
    const asked: Tab = TABS.find(([k]) => k === start.tab)?.[0] ?? 'overview';
    const [tab, setTab] = useState<Tab>(asked);
    const [seen, setSeen] = useState(asked);
    if (seen !== asked) { setSeen(asked); setTab(asked); }
    const pick = (t: Tab) => {
        setTab(t);
        const url = new URL(window.location.href);
        if (t === 'overview') url.searchParams.delete('tab'); else url.searchParams.set('tab', t);
        url.searchParams.delete('page');
        window.history.replaceState(null, '', url);
    };
    // On a phone the row of tabs scrolls sideways: keep the open one in view.
    const nav = useRef<HTMLElement>(null);
    useEffect(() => {
        const open = nav.current?.querySelector<HTMLElement>('[aria-current]');
        if (open) nav.current!.scrollLeft = open.offsetLeft - (nav.current!.clientWidth - open.offsetWidth) / 2;
    }, [tab]);
    const popular = useMemo(() => popularConsoles(consoles, stats, dates.shown), [consoles, stats, dates.shown]);
    const props: TabProps = { stats, extras, consoles, popular, dates };
    const dated = tab !== 'google' && tab !== 'want';

    return (
        <>
            <Crumbs items={[{ label: 'Hub', href: '/admin' }, { label: 'Insights' }]} />
            <AdminTitle sub="Who visits, what they read and what they buy." actions={dated ? <RangeChips dates={dates} /> : undefined}>Insights</AdminTitle>
            {dated && <RangeNote dates={dates} />}
            <nav ref={nav} aria-label="Insights sections" className="relative mb-4 flex overflow-x-auto border-b border-line">
                {TABS.map(([k, l]) => (
                    <button key={k} type="button" aria-current={tab === k ? 'page' : undefined} onClick={() => pick(k)}
                        className={`shrink-0 h-11 px-4 -mb-px border-b-2 text-ds-body whitespace-nowrap ${tab === k ? 'border-page text-fg' : 'border-transparent text-fg-secondary hover:text-fg'}`}>{l}</button>
                ))}
            </nav>
            {tab === 'overview' && <OverviewTab {...props} />}
            {tab === 'consoles' && <ConsolesTab {...props} />}
            {tab === 'articles' && <ArticlesTab {...props} start={start.page} />}
            {tab === 'money' && <MoneyTab {...props} />}
            {tab === 'want' && <WantTab {...props} />}
            {tab === 'google' && <GoogleTab {...props} />}
            {dated && <TrafficNote traffic={stats.traffic} className="mt-6" />}
        </>
    );
}
