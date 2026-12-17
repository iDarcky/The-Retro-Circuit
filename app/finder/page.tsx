import { Metadata } from 'next';
import { PageHeader } from '@/components/ds';
import FinderV2 from '@/components/finder-v2/FinderV2';
import { supabaseAnon } from '@/lib/supabase/anon';

export const metadata: Metadata = {
    title: { absolute: 'Find the Best Retro Handheld for You | The Retro Circuit Quiz' },
    description: "Not sure which retro handheld to buy? Answer a few quick questions about your budget and emulation needs, and we'll match you with the perfect device.",
    alternates: { canonical: '/finder' },
};

/* The Finder on the design system: the usual page header, then Bit hosting the eight
 * questions and the matches (components/finder-v2). Violet, like every "Find my handheld" button. */
/** How many handhelds are published. Read at build time (the page is static). */
async function publishedCount(): Promise<number | null> {
    const { count, error } = await supabaseAnon.from('consoles').select('id', { count: 'exact', head: true }).eq('status', 'published');
    return error ? null : count;
}

export default async function FinderPage() {
    const count = await publishedCount();
    return (
        <main data-page="home" className="bg-surface-page min-h-screen text-fg pb-24">
            <div className="px-5 md:px-12">
                <div className="max-w-[1400px] mx-auto">
                    <PageHeader
                        lead="The"
                        accent="Finder"
                        subtitle={`Answer a few questions, play a quiz, or just ask Bit. Every answer comes from the same catalogue of ${count ? `${count} ` : ''}handhelds.`}
                    />
                    <div className="border-t border-line pt-8 md:pt-10">
                        <FinderV2 base="/finder" />
                    </div>
                </div>
            </div>
        </main>
    );
}
