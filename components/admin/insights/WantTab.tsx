'use client';

import { useMemo, type ReactNode } from 'react';
import { BarList, Panel, StatRow, StatTile } from '../kit/stats';
import { shortDay } from '../../../lib/admin/ranges';
import { addTo, num, topOf, type SiteEvent } from '../../../lib/admin/stats';
import type { TabProps } from './shared';

/** What visitors type, pick, compare and can't find, over everything counted. */
function countWants(events: SiteEvent[]) {
    const searches = new Map<string, number>(), searchTo = new Map<string, string>(), none = new Map<string, number>();
    const steps = new Map<number, number>(), answers = new Map<number, Map<string, number>>();
    const pairs = new Map<string, number>(), missing = new Map<string, number>(), missingFrom = new Map<string, string>(), picks = new Map<string, number>();
    let searched = 0, reached = 0, noMatch = 0, compared = 0, lost = 0;
    for (const { name, props: p } of events) {
        if (name === 'search') {
            searched++;
            const q = String(p.q ?? '').trim();
            addTo(searches, q);
            if (p.results === 0) addTo(none, q);
            if (p.to && !searchTo.has(q)) searchTo.set(q, String(p.to));
        } else if (name === 'search_none') addTo(none, String(p.q ?? '').trim().toLowerCase());
        else if (name === 'finder_answer') {
            const s = Number(p.step);
            if (!s) continue;
            steps.set(s, (steps.get(s) ?? 0) + 1);
            const m = answers.get(s) ?? new Map<string, number>();
            addTo(m, String(p.label ?? p.answer ?? ''));
            answers.set(s, m);
        } else if (name === 'finder_results') { reached++; if (!p.count) noMatch++; }
        else if (name === 'finder_pick') { if (p.slug) addTo(picks, `${p.slug} (${p.action})`); }
        else if (name === 'vs_pick') { if (p.a && p.b) { compared++; addTo(pairs, [p.a, p.b].sort().join(' vs ')); } }
        else if (name === 'not_found' && p.url) {
            lost++;
            addTo(missing, String(p.url));
            if (p.from && !missingFrom.has(String(p.url))) missingFrom.set(String(p.url), String(p.from));
        }
    }
    return { searches, searchTo, none, steps, answers, pairs, missing, missingFrom, picks, searched, reached, noMatch, compared, lost };
}

const Small = ({ children }: { children: ReactNode }) => <span className="block mt-1 font-mono text-ds-caption text-fg-muted truncate">{children}</span>;

export default function WantTab({ extras }: TabProps) {
    const w = useMemo(() => countWants(extras.events), [extras.events]);
    const first = extras.events.find(e => e.name !== 'awards')?.day;
    const since = first ? `Since ${shortDay(first)}` : 'Nothing counted yet';
    const started = w.steps.get(1) ?? 0;
    return (
        <>
            <StatRow>
                <StatTile label="Started the Finder" value={num(started)} sub={`${num(w.reached)} reached the 3 picks${w.noMatch ? `, ${w.noMatch} got no match` : ''}`} />
                <StatTile label="Pairs compared" value={num(w.compared)} sub="Picked on the VS page" />
                <StatTile label="Searches" value={num(w.searched)} sub={since} />
                <StatTile label="Missing pages hit" value={num(w.lost)} tone={w.lost ? 'warning' : undefined} sub="Bots are left out" />
            </StatRow>
            <div className="mt-4 grid grid-cols-1 lg:grid-cols-6 gap-4">
                <Panel title="Finder: where people stop" action={since} className="lg:col-span-3"
                    note="How many people answered each question. A big drop means that question loses people. People who open a saved link skip straight to the picks, so that bar can be higher.">
                    <BarList empty="" rows={[...extras.finderQuestions.map((q, i) => [`${i + 1}. ${q}`, w.steps.get(i + 1) ?? 0] as [string, number]), ['Saw their 3 picks', w.reached]]}
                        note={l => {
                            const n = Number(l.split('.')[0]), m = w.answers.get(n);
                            const b = m && topOf(m, 1)[0], total = w.steps.get(n) ?? 0;
                            return b ? <Small>{b[1] < 2 && total > 1 ? 'No favourite answer yet' : `Top answer: ${b[0]} (${b[1]} of ${total})`}</Small> : null;
                        }} />
                </Panel>
                <div className="lg:col-span-3 grid gap-4 content-start">
                    <Panel title="Pairs people compare" action={since} note="A pair picked often deserves its own written comparison.">
                        <BarList rows={topOf(w.pairs, 12)} empty="None yet." />
                    </Panel>
                    <Panel title="Finder picks people clicked" action={since} note="Which of the 3 picks people opened. page = full specs, buy = shop button, vs = compare.">
                        <BarList rows={topOf(w.picks, 10)} empty="None yet." />
                    </Panel>
                </div>
                <Panel title="Searched, not found" action={since} className="lg:col-span-2" note="Ideas for the next consoles to add.">
                    <BarList rows={topOf(w.none, 15)} empty="None yet." colourOf={() => 'var(--status-warning)'} />
                </Panel>
                <Panel title="Top searches" action={since} className="lg:col-span-2" note="What people type, and where the first of them ended up.">
                    <BarList rows={topOf(w.searches, 15)} empty="None yet." note={l => (w.searchTo.get(l) ? <Small>→ {w.searchTo.get(l)}</Small> : null)} />
                </Panel>
                <Panel title="Links that lead nowhere" action={since} className="lg:col-span-2" note="Real visitors hit these missing pages. Make the page, or ask for a redirect to the closest one.">
                    <BarList rows={topOf(w.missing, 15)} empty="None yet." colourOf={() => 'var(--status-warning)'} note={l => (w.missingFrom.get(l) ? <Small>from {w.missingFrom.get(l)}</Small> : null)} />
                </Panel>
            </div>
        </>
    );
}
