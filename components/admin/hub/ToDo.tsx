'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from '../shell/AdminLink';
import { markConsoleReleased } from '../../../app/actions/dashboard';
import { Panel, PanelLink, Quiet, chipClass } from '../kit/stats';
import { Thumb } from '../kit/table';
import { outlineBtn } from '../shell/ui';
import { doneState, doneWords, fullName, inBacklog, lacksLink, num, readyToPublish, releasePassed, type CatalogueRow, type PopularRow } from '../../../lib/admin/stats';
import { shortDay } from '../../../lib/admin/ranges';

function Row({ n, title, sub, href, warn = false }: { n: number; title: string; sub: string; href: string; warn?: boolean }) {
    return (
        <Link href={href} className="group flex items-center gap-4 px-5 py-3 border-t border-line first:border-t-0 hover:bg-surface-raised">
            <span className={`w-14 shrink-0 text-right text-[24px] leading-none font-semibold tabular-nums ${!n ? 'text-fg-muted' : warn ? 'text-status-warning' : 'text-fg'}`}>{num(n)}</span>
            <span className="min-w-0">
                <span className="block text-ds-body text-fg">{title}</span>
                <span className="block text-ds-caption text-fg-muted">{sub}</span>
            </span>
            <span className="ml-auto text-fg-muted group-hover:text-fg" aria-hidden="true">→</span>
        </Link>
    );
}

const editedAt = (iso: string) =>
    new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Bucharest' });

/** What needs the owner, before any numbers (owner, 2026-12-25). */
export default function ToDo({ consoles, popular, newReports, today, hasVisitors }: {
    consoles: CatalogueRow[]; popular: PopularRow[]; newReports: number; today: string; hasVisitors: boolean;
}) {
    const router = useRouter();
    const [recent, setRecent] = useState(false);
    const [pending, start] = useTransition();
    const [busy, setBusy] = useState<string | null>(null);
    const [failed, setFailed] = useState<string | null>(null);

    const live = consoles.filter(c => c.status === 'published');
    const ready = consoles.filter(readyToPublish).length;
    const noPhoto = consoles.filter(c => inBacklog(c) && !c.hasPhoto).length;
    const passed = consoles.filter(c => c.status !== 'archived' && releasePassed(c, today));
    const first = popular.filter(r => doneState(r.c) !== 'done').sort((a, b) => b.v30 - a.v30 || b.clicks - a.clicks || a.name.localeCompare(b.name)).slice(0, 5);
    const edited = consoles.filter(c => c.updatedAt).sort((a, b) => (a.updatedAt! < b.updatedAt! ? 1 : -1)).slice(0, 5);

    const release = (id: string) => {
        setBusy(id);
        setFailed(null);
        start(async () => {
            const r = await markConsoleReleased(id);
            if (!r.success) setFailed(r.message ?? 'Couldn’t save that.');
            router.refresh();
        });
    };
    const line = (c: CatalogueRow, sub: string, right: string | null) => (
        <li key={c.id} className="border-t border-line first:border-t-0">
            <Link href={`/admin/consoles/${c.slug}`} className="flex items-center gap-3.5 px-5 py-2.5 hover:bg-surface-raised">
                <Thumb src={c.image} size={44} />
                <span className="min-w-0">
                    <span className="block truncate text-ds-body text-fg">{fullName(c)}</span>
                    <span className="block truncate text-ds-caption text-fg-muted">{sub}</span>
                </span>
                {right && <span className="ml-auto font-mono text-ds-caption tabular-nums text-fg-secondary whitespace-nowrap">{right}</span>}
            </Link>
        </li>
    );

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Panel title="To do" flush action={<PanelLink href="/admin/report">Console report</PanelLink>}>
                <Row n={live.filter(lacksLink).length} warn title="Consoles without a buy link" sub="Their button only opens an Amazon search" href="/admin/report?show=link" />
                <Row n={live.filter(c => doneState(c) === 'check').length} title="Consoles that only need your check" sub="Photo, price and buy link are in" href="/admin/report?show=check" />
                <Row n={ready} title="Drafts ready to publish" sub="Photo, variant and price are in" href="/admin/consoles?gap=READY" />
                <Row n={noPhoto} title="Drafts missing a photo" sub="The main thing that blocks publishing" href="/admin/consoles?gap=NO_IMAGE" />
                <Row n={newReports} warn title="New visitor reports" sub="From the “Suggest a fix” form" href="/admin/reports" />
            </Panel>
            <Panel title={recent ? 'Pick up where you left off' : 'Start with these'} flush
                action={
                    <span className="flex gap-1.5" role="group" aria-label="Which consoles to list">
                        <button type="button" aria-pressed={!recent} onClick={() => setRecent(false)} className={chipClass(!recent)}>Most visited</button>
                        <button type="button" aria-pressed={recent} onClick={() => setRecent(true)} className={chipClass(recent)}>Last edited</button>
                    </span>
                }>
                <ul>
                    {recent
                        ? edited.map(c => line(c, `Edited ${editedAt(c.updatedAt!)}`, c.status === 'published' ? 'Live' : c.status === 'review' ? 'In review' : c.status === 'archived' ? 'Archived' : 'Draft'))
                        : first.map(r => line(r.c, doneWords(r.c), hasVisitors ? `${num(r.v30)} in 30 days` : null))}
                </ul>
                {!recent && !first.length && <div className="p-5"><Quiet>Every live console is done.</Quiet></div>}
            </Panel>
            {passed.length > 0 && (
                <Panel title="Release date passed" className="lg:col-span-2" flush action="Still marked as upcoming. One press changes the badge on the site.">
                    <ul>
                        {passed.map(c => (
                            <li key={c.id} className="flex items-center gap-3 px-5 py-2.5 border-t border-line first:border-t-0">
                                <Link href={`/admin/consoles/${c.slug}`} className="min-w-0 truncate text-ds-body text-fg hover:text-page-2">{fullName(c)}</Link>
                                <span className="text-ds-caption text-fg-muted whitespace-nowrap">{shortDay(c.firstRelease!)}</span>
                                <button type="button" onClick={() => release(c.id)} disabled={pending && busy === c.id} className={`${outlineBtn} ml-auto h-8 px-3`}>
                                    {pending && busy === c.id ? 'Saving…' : 'Mark released'}
                                </button>
                            </li>
                        ))}
                    </ul>
                    {failed && <p className="px-5 py-3 border-t border-line text-ds-caption text-status-error" role="alert">{failed}</p>}
                </Panel>
            )}
        </div>
    );
}
