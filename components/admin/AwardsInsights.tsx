'use client';

import { useMemo } from 'react';
import { minutes, type Click, type SiteEvent } from '../../lib/admin/stats';
import { BarList, Panel, StatRow, StatTile } from './kit/stats';

/**
 * The "Awards page" box on Insights (owner, 2026-12-24: "do people get there and how far?").
 * Counted from `awards` site events (lib/awards/track.ts, components/awards/AwardsTracker.tsx),
 * one browser tab = one visit. Your own browser never counts (it has opened the admin), and
 * neither do previews or bots. Counting started 24 Dec 2026.
 */

const words = (id: string) => {
    const s = id.replace(/-/g, ' ').replace(/\bd pad\b/i, 'D-Pad');
    return s.charAt(0).toUpperCase() + s.slice(1);
};

export function countAwards(events: SiteEvent[], clicks: Click[]) {
    type Visit = { from?: string; furthest: number; secs: number; reveals: Set<string>; why: Set<string>; votes: number; shares: number };
    const visits = new Map<string, Visit>();
    const slideAt = new Map<string, number>(); // slide id -> its place on the page
    const reached = new Map<string, Set<string>>(); // slide id -> tabs
    const revealed = new Map<string, number>(), opened = new Map<string, number>(), loved = new Map<string, number>(), disliked = new Map<string, number>();
    let total = 0;
    let anon = 0;
    for (const e of events) {
        if (e.name !== 'awards') continue;
        const tab = e.tab || `anon-${anon++}`;
        const v = visits.get(tab) ?? { furthest: 0, secs: 0, reveals: new Set(), why: new Set(), votes: 0, shares: 0 };
        visits.set(tab, v);
        const p = e.props ?? {};
        if (Number(p.of)) total = Math.max(total, Number(p.of));
        switch (p.step) {
            case 'open': v.from ??= String(p.from ?? 'Unknown'); break;
            case 'slide': {
                const n = Number(p.n) || 0, id = String(p.id ?? '');
                v.furthest = Math.max(v.furthest, n);
                if (id) {
                    slideAt.set(id, n);
                    const s = reached.get(id) ?? new Set<string>();
                    s.add(tab);
                    reached.set(id, s);
                }
                break;
            }
            case 'leave': v.secs = Math.max(v.secs, Number(p.secs) || 0); v.furthest = Math.max(v.furthest, Number(p.furthest) || 0); break;
            case 'reveal': if (p.award && !v.reveals.has(p.award)) { v.reveals.add(p.award); revealed.set(p.award, (revealed.get(p.award) ?? 0) + 1); } break;
            case 'why': if (p.award && !v.why.has(p.award)) { v.why.add(p.award); opened.set(p.award, (opened.get(p.award) ?? 0) + 1); } break;
            case 'vote': v.votes++; if (p.award) (p.liked ? loved : disliked).set(p.award, ((p.liked ? loved : disliked).get(p.award) ?? 0) + 1); break;
            case 'share': v.shares++; break;
        }
    }
    const list = [...visits.values()];
    const from = new Map<string, number>();
    for (const v of list) from.set(v.from ?? 'Unknown (left before it loaded)', (from.get(v.from ?? 'Unknown (left before it loaded)') ?? 0) + 1);
    const secs = list.map(v => v.secs).filter(Boolean).sort((a, b) => a - b);
    const median = secs.length ? secs[Math.floor(secs.length / 2)] : null;
    const slides = [...reached.entries()].map(([id, s]) => [id, s.size, slideAt.get(id) ?? 0] as const).sort((a, b) => a[2] - b[2]);
    const buys = clicks.filter(c => c.from.startsWith('/awards'));
    return {
        visits: list.length,
        total,
        median,
        pastHalf: total ? list.filter(v => v.furthest > total / 2).length : 0,
        toEnd: total ? list.filter(v => v.furthest >= total - 1).length : 0,
        revealedAny: list.filter(v => v.reveals.size).length,
        votes: list.reduce((a, v) => a + v.votes, 0),
        voters: list.filter(v => v.votes).length,
        shares: list.reduce((a, v) => a + v.shares, 0),
        whyAny: list.filter(v => v.why.size).length,
        from: [...from.entries()].sort((a, b) => b[1] - a[1]),
        slides,
        revealed: [...revealed.entries()].sort((a, b) => b[1] - a[1]),
        opened: [...opened.entries()].sort((a, b) => b[1] - a[1]),
        loved, disliked,
        buys: buys.length,
        buyConsoles: [...buys.reduce((m, c) => m.set(c.name, (m.get(c.name) ?? 0) + 1), new Map<string, number>()).entries()].sort((a, b) => b[1] - a[1]),
    };
}

export default function AwardsInsights({ events, clicks }: { events: SiteEvent[]; clicks: Click[] }) {
    const a = useMemo(() => countAwards(events, clicks), [events, clicks]);
    const pct = (n: number) => (a.visits ? ` (${Math.round((n / a.visits) * 100)}%)` : '');
    const none = 'Nobody in these dates.';
    return (
        <>
            <StatRow>
                <StatTile label="Opened the awards" value={a.visits}
                    sub={<>One per browser tab. Your own visits don’t count.</>} />
                <StatTile label="Got past halfway" value={a.visits ? `${a.pastHalf}${pct(a.pastHalf)}` : '–'}
                    sub={<>{a.toEnd} reached the end</>} />
                <StatTile label="Revealed a winner" value={a.visits ? `${a.revealedAny}${pct(a.revealedAny)}` : '–'}
                    sub={<>{a.whyAny} opened a “why it won”</>} />
                <StatTile label="Time on the page" value={a.median == null ? '–' : minutes(a.median)}
                    sub={<>Half stay longer than this · {a.votes} votes · {a.shares} shares</>} />
            </StatRow>
            <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Panel title="How far people get" note="How many visits reached each slide, top to bottom. Where the bars drop is where people give up. Counting started 24 Dec.">
                    <BarList rows={a.slides.map(([id, n, at]) => [`${at}. ${words(id)}`, n] as [string, number])} empty={none} />
                </Panel>
                <div className="grid gap-4 content-start">
                    <Panel title="Where they came from" note="The page or site just before the awards. “Typed or shared link” also covers apps that hide where a link came from.">
                        <BarList rows={a.from} empty={none} />
                    </Panel>
                    <Panel title="Winners revealed" note="Which awards people pressed reveal on, with hearts and thumbs down.">
                        <BarList rows={a.revealed.map(([id, n]) => [words(id), n] as [string, number])} empty={none}
                            note={l => {
                                const id = a.revealed.find(([x]) => words(x) === l)?.[0] ?? '';
                                const h = a.loved.get(id) ?? 0, d = a.disliked.get(id) ?? 0;
                                const w = a.opened.find(([x]) => x === id)?.[1] ?? 0;
                                return h || d || w ? <span className="block mt-1 font-mono text-ds-caption text-fg-muted">{h} loved · {d} not this pick · {w} read why</span> : null;
                            }} />
                    </Panel>
                    <Panel title="Buy clicks from the awards" note="Shop clicks made on the awards page itself.">
                        <BarList rows={a.buyConsoles} empty="None in these dates." />
                    </Panel>
                </div>
            </div>
        </>
    );
}
