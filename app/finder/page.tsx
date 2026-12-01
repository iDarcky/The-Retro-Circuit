import { Metadata } from 'next';
import { PageHeader } from '@/components/ds';
import FinderV2 from '@/components/finder-v2/FinderV2';

export const metadata: Metadata = {
    title: { absolute: 'Find the Best Retro Handheld for You | The Retro Circuit Quiz' },
    description: "Not sure which retro handheld to buy? Answer a few quick questions about your budget and emulation needs, and we'll match you with the perfect device.",
    alternates: { canonical: '/finder' },
};

/* The Finder on the design system: the usual page header, then Bit hosting the eight
 * questions and the matches (components/finder-v2). Violet, like every "Help me pick". */
export default function FinderPage() {
    return (
        <main data-page="home" className="bg-surface-page min-h-screen text-fg pb-24">
            <div className="px-5 md:px-12">
                <div className="max-w-[1400px] mx-auto">
                    <PageHeader lead="Handheld" accent="Finder" subtitle="Eight quick questions, and Bit narrows the catalogue down to the handhelds that fit you." />
                    <div className="border-t border-line pt-8 md:pt-10">
                        <FinderV2 base="/finder" />
                    </div>
                </div>
            </div>
        </main>
    );
}
