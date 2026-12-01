import Link from '../ui/HoverPrefetchLink';
import { ArrowRight } from 'lucide-react';

/* The four places to go, right under "Just added": each tile carries its page's colour
 * as a top line (Vault cyan, VS blue, News orange, Fabricators green). */
const TILES = [
    { href: '/consoles', title: 'Consoles', line: 'Every handheld, every spec', accent: 'border-t-cyan-400' },
    { href: '/arena', title: 'VS Mode', line: 'Any two, side by side', accent: 'border-t-blue-500' },
    { href: '/news', title: 'News & Guides', line: 'Buying guides and rankings', accent: 'border-t-orange-400' },
    { href: '/fabricators', title: 'Fabricators', line: 'The brands behind them', accent: 'border-t-emerald-400' },
];

export default function SectionTiles() {
    return (
        <nav aria-label="Sections" className="px-5 md:px-12 pt-14 md:pt-20">
            <div className="max-w-[1200px] mx-auto grid grid-cols-2 md:grid-cols-4 pl-px pt-px">
                {TILES.map((t) => (
                    <Link key={t.href} href={t.href} className={`group -ml-px -mt-px px-4 py-4 md:py-5 border border-line border-t-2 ${t.accent} bg-surface-card hover:bg-surface-raised transition-colors min-w-0`}>
                        <span className="flex items-center justify-between gap-2">
                            <span className="text-ds-body font-semibold text-fg">{t.title}</span>
                            <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" className="shrink-0 text-fg-muted group-hover:text-fg group-hover:translate-x-0.5 transition" />
                        </span>
                        <span className="mt-1 block font-mono text-ds-caption text-fg-muted">{t.line}</span>
                    </Link>
                ))}
            </div>
        </nav>
    );
}
