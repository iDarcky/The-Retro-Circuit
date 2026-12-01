'use client';

import { useState, type FC } from 'react';
import { SYSTEM_TIERS, SCORE_MAP } from '../../../lib/config/emulation';

/** 'CLASSIC 2D' -> 'Classic 2D', 'MODERN & HD' -> 'Modern & HD'. */
const sentence = (t: string) => t.toLowerCase().replace(/\b(\d)d\b/g, '$1D').replace(/\bhd\b/g, 'HD').replace(/^./, (c) => c.toUpperCase());
import type { EmulationProfile } from '../../../lib/types';

/* Playability, one row per tier.
 *
 * 23 systems fit no single row at any width, and an auto-fit grid left ragged gaps.
 * A row per tier fills naturally and makes the tier structure visible instead of
 * implied — which matters because the tier is what the Circuit Score's Reach measures.
 *
 * Ungraded systems are hidden rather than shown empty: a blank cell reads as "bad at
 * Xbox" when it means "nobody has tested it". The count of what is hidden is printed
 * underneath so the omission is visible. */

const GRADE_CLASS: Record<number, string> = {
    5: 'bg-status-success',
    4: 'bg-status-success',
    3: 'bg-fg-secondary',
    2: 'bg-status-warning',
    1: 'bg-status-error',
};

/** Minimum grade each filter admits. */
const FILTERS = [
    { key: 'all', label: 'All', min: 1 },
    { key: 'playable', label: 'Playable and up', min: 3 },
    { key: 'great', label: 'Great and up', min: 4 },
    { key: 'perfect', label: 'Perfect', min: 5 },
] as const;

type FilterKey = typeof FILTERS[number]['key'];

const PlayabilityTiers: FC<{ profile?: EmulationProfile | null; footnote?: boolean }> = ({ profile, footnote = true }) => {
    const [filter, setFilter] = useState<FilterKey>('all');
    if (!profile) return null;

    const min = FILTERS.find(f => f.key === filter)?.min ?? 1;

    const rows = SYSTEM_TIERS.map((tier, i) => {
        const systems = tier.systems
            .map(sys => ({ ...sys, grade: String((profile as any)[sys.key] ?? '') }))
            .filter(s => s.grade && SCORE_MAP[s.grade] > 0);
        return { n: i + 1, title: sentence(tier.title.replace(/^TIER \d+:\s*/, '')), systems };
    }).filter(r => r.systems.length > 0);

    if (rows.length === 0) return null;

    const shown = rows.reduce((n, r) => n + r.systems.length, 0);
    const total = SYSTEM_TIERS.reduce((n, t) => n + t.systems.length, 0);

    return (
        <div>
            <div className="flex flex-wrap items-center gap-3 mb-4">
                <span className="font-mono text-ds-caption text-fg-muted">Show</span>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Filter systems by grade">
                    {FILTERS.map(f => (
                        <button
                            key={f.key}
                            type="button"
                            onClick={() => setFilter(f.key)}
                            aria-pressed={filter === f.key}
                            className={`px-3 py-1.5 border font-mono text-ds-caption transition-colors ${
                                filter === f.key
                                    ? 'border-fg text-fg bg-surface-raised'
                                    : 'border-line text-fg-muted hover:text-fg hover:border-fg-muted'
                            }`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* One block per tier: a small heading, then even tiles. Tiles keep one width
                whatever the tier holds, so a tier of two no longer stretches across the page. */}
            <div className="flex flex-col gap-6">
                {rows.map(row => (
                    <div key={row.n}>
                        <div className="flex items-baseline gap-2 mb-2">
                            <span className="font-mono text-ds-caption text-fg-muted">Tier {row.n}</span>
                            <span className="font-mono text-ds-label text-fg-secondary">{row.title}</span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                            {row.systems.map(sys => {
                                const value = SCORE_MAP[sys.grade] ?? 0;
                                const dim = value < min;
                                return (
                                    <div
                                        key={sys.key}
                                        title={`${sys.label}: ${sys.grade}`}
                                        className={`border border-line bg-surface-card px-3 py-3 transition-opacity ${dim ? 'opacity-25' : ''}`}
                                    >
                                        <div className="flex items-baseline justify-between gap-2">
                                            <span className="text-ds-label text-fg truncate">{sys.label}</span>
                                            <span className="font-mono text-ds-caption text-fg-muted shrink-0">{sys.grade}</span>
                                        </div>
                                        <div className="flex gap-0.5 mt-2.5" aria-hidden="true">
                                            {[1, 2, 3, 4, 5].map(n => (
                                                <span
                                                    key={n}
                                                    className={`h-1.5 flex-1 ${n <= value ? GRADE_CLASS[value] : 'bg-line'}`}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>

            {footnote && <div className="font-mono text-ds-caption text-fg-muted mt-3">
                {shown} of {total} systems graded
                {shown < total && <> · the rest are untested, not unplayable</>}
            </div>}
        </div>
    );
};

export default PlayabilityTiers;
