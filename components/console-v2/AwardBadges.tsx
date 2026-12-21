import Link from '../ui/HoverPrefetchLink';
import { ChevronRight } from 'lucide-react';
import { Trophy } from '../awards/Trophy';
import type { AwardBadge } from '../../lib/awards/badges';

/**
 * Under the buy box: the awards this console won, each linking to its slide on the awards
 * page. One box per edition, one line per award.
 */
export default function AwardBadges({ awards, className = '' }: { awards: AwardBadge[]; className?: string }) {
    if (!awards.length) return null;
    const editions = [...new Set(awards.map((a) => a.edition))];
    return (
        <div className={`flex flex-col gap-3 ${className}`}>
            {editions.map((edition) => (
                <div key={edition} className="border border-line bg-surface-card text-left">
                    <p className="m-0 flex items-center gap-2.5 px-4 pt-3 font-mono text-ds-caption text-fg-muted">
                        <Trophy finish="gold" className="w-5 h-auto shrink-0" />
                        {edition}
                    </p>
                    <ul className="m-0 mt-1.5 p-0 list-none">
                        {awards.filter((a) => a.edition === edition).map((a) => (
                            <li key={a.href}>
                                <Link
                                    href={a.href}
                                    className="group flex items-center gap-3 px-4 py-2.5 border-t border-line first:border-t-0 hover:bg-surface-raised"
                                >
                                    <span className="min-w-0">
                                        <span className="block text-ds-body font-semibold text-fg">
                                            {a.award} <span className="font-normal text-fg-secondary">winner</span>
                                        </span>
                                        {a.subtitle && <span className="block font-mono text-ds-caption text-fg-muted">{a.subtitle}</span>}
                                    </span>
                                    <ChevronRight className="ml-auto w-4 h-4 shrink-0 text-fg-muted group-hover:text-fg" aria-hidden />
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
        </div>
    );
}
