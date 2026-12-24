'use client';

/* "Back to your results": after finishing the Finder, opening a match's full specs or a
 * comparison shows this bar at the top of the page, so the results are always one tap
 * away. The Finder writes the results URL to sessionStorage when you leave from its
 * results (rememberFinderResults); the bar shows on console and VS pages for the rest of
 * the tab's visit, until you close it or start the Finder over. */

import { useEffect, useState } from 'react';
import Link from '../ui/HoverPrefetchLink';
import { usePathname } from 'next/navigation';
import { ArrowLeft, X } from 'lucide-react';

const KEY = 'finder:return';
const SHOW_ON = /^\/(consoles|arena)\/./;

export function rememberFinderResults(url: string) {
    try { sessionStorage.setItem(KEY, url); } catch { /* private mode: no banner, no harm */ }
}

export function forgetFinderResults() {
    try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
}

const COLORS = ['bg-violet-500', 'bg-cyan-400', 'bg-yellow-400', 'bg-emerald-400', 'bg-orange-400', 'bg-pink-400'];

export default function FinderReturnBanner() {
    const pathname = usePathname();
    const [saved, setSaved] = useState<string | null>(null);
    const shown = SHOW_ON.test(pathname || '');

    useEffect(() => {
        if (!shown) return;
        let url: string | null = null;
        try { url = sessionStorage.getItem(KEY); } catch { /* private mode */ }
        // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage is browser-only, read after mount
        setSaved(url && url.startsWith('/finder') ? url : null);
    }, [pathname, shown]);
    const href = shown ? saved : null;

    if (!href) return null;

    return (
        // Sticky: Next scrolls a new page's own top into view, which sits just below this
        // layout-level bar, so a static bar would start scrolled out of sight.
        <div className="sticky top-0 z-30 bg-surface-raised border-b border-line">
            <div className="max-w-[1120px] mx-auto px-5 lg:px-10 h-12 flex items-center gap-4 font-read text-[17px] tracking-normal text-fg">
                <span className="hidden sm:flex shrink-0" aria-hidden>
                    {COLORS.map((c) => <span key={c} className={`w-2 h-4 ${c}`} />)}
                </span>
                <Link
                    href={href}
                    className="inline-flex items-center gap-2 h-full font-semibold hover:underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-500"
                >
                    <ArrowLeft size={20} aria-hidden /> Back to your Finder results
                </Link>
                <button
                    type="button"
                    onClick={() => { forgetFinderResults(); setSaved(null); }}
                    aria-label="Hide this bar"
                    className="ml-auto flex items-center justify-center h-11 w-11 -mr-3 text-fg-secondary hover:text-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-500"
                >
                    <X size={22} aria-hidden />
                </button>
            </div>
        </div>
    );
}
