import Link from '../ui/HoverPrefetchLink';
import { ArrowRight } from 'lucide-react';
import Bit from '../brand/Bit';

/* "Not sure what to buy?": the Finder offer near the end of the homepage, with Bit. */
export default function FinderBlock() {
    return (
        <section className="px-5 md:px-12 pt-16 md:pt-28" aria-labelledby="finder-heading">
            <div className="max-w-[1200px] mx-auto border border-line border-l-2 border-l-violet-500 bg-surface-card px-5 py-6 md:px-8 md:py-8 flex flex-col md:flex-row md:items-center gap-5 md:gap-10">
                <span className="hidden md:block shrink-0" aria-hidden="true"><Bit size={96} /></span>
                <div className="flex-1">
                    <h2 id="finder-heading" className="font-pixel text-ds-title text-violet-400">Not sure what to buy?</h2>
                    <p className="mt-3 max-w-[56ch] text-ds-body text-fg-secondary leading-relaxed">
                        Answer a few questions about what you want to play, your budget and the shape you like. Bit narrows the catalogue down to a short list.
                    </p>
                </div>
                <Link href="/finder" className="shrink-0 flex items-center justify-center gap-2 px-5 py-3 bg-violet-600 hover:bg-violet-500 text-white font-mono text-ds-label transition-colors">
                    Find my handheld: 1-minute quiz <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
                </Link>
            </div>
        </section>
    );
}
