import type { FC } from 'react';
import { SYSTEM_TIERS, SCORE_MAP } from '../../lib/config/emulation';
import type { EmulationProfile } from '../../lib/types';

/* Playability as one row of small chips per tier, so it sits above the specs instead of
 * taking a tab of its own. Each chip is a colour square, the system and its grade.
 * Ungraded systems are left out. Each chip names its grade, so no legend is needed. */

const sentence = (t: string) => t.toLowerCase().replace(/\b(\d)d\b/g, '$1D').replace(/\bhd\b/g, 'HD').replace(/ & /g, ' and ').replace(/^./, (c) => c.toUpperCase());

/** Square colour per grade. Great is a paler green than Perfect so the two read apart. */
const SWATCH: Record<number, string> = {
    5: 'bg-status-success',
    4: 'bg-status-success opacity-50',
    3: 'bg-fg-secondary',
    2: 'bg-status-warning',
    1: 'bg-status-error',
};

const PlayabilityChips: FC<{ profile?: EmulationProfile | null }> = ({ profile }) => {
    if (!profile) return null;

    const rows = SYSTEM_TIERS.map((tier, i) => ({
        n: i + 1,
        title: sentence(tier.title.replace(/^TIER \d+:\s*/, '')),
        systems: tier.systems
            .map((sys) => ({ ...sys, grade: String((profile as any)[sys.key] ?? '') }))
            .filter((s) => s.grade && SCORE_MAP[s.grade] > 0),
    })).filter((r) => r.systems.length > 0);

    if (rows.length === 0) return null;

    return (
        <div>
            <div className="border-y border-line divide-y divide-line">
                {rows.map((row) => (
                    <div key={row.n} className="grid md:grid-cols-[160px_1fr] gap-x-4 gap-y-2 py-3">
                        <div className="font-mono text-ds-caption leading-tight">
                            <span className="text-fg-muted">Tier {row.n}</span>
                            <span className="text-fg-secondary md:block"> {row.title}</span>
                        </div>
                        <ul className="flex flex-wrap gap-1.5">
                            {row.systems.map((sys) => {
                                const value = SCORE_MAP[sys.grade] ?? 0;
                                return (
                                    <li key={sys.key} className="inline-flex items-center gap-2 border border-line bg-surface-card px-2 py-1 font-mono text-ds-caption">
                                        <span aria-hidden="true" className={`w-2 h-2 shrink-0 ${SWATCH[value] ?? 'bg-line'}`} />
                                        <span className="text-fg">{sys.label}</span>
                                        <span className="text-fg-muted">{sys.grade}</span>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default PlayabilityChips;
