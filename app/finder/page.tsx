import { Metadata } from 'next';
import { Look } from '@/components/look/Look';
import FinderV2 from '@/components/finder-v2/FinderV2';
import { supabaseAnon } from '@/lib/supabase/anon';

export const metadata: Metadata = {
    title: { absolute: 'Find the Best Retro Handheld for You | The Retro Circuit Quiz' },
    description: "Not sure which retro handheld to buy? Answer a few quick questions about your budget and emulation needs, and we'll match you with the perfect device.",
    alternates: { canonical: '/finder' },
};

/** How many handhelds are published. Read at build time (the page is static). */
async function publishedCount(): Promise<number | null> {
    const { count, error } = await supabaseAnon.from('consoles').select('id', { count: 'exact', head: true }).eq('status', 'published');
    return error ? null : count;
}

/** Bit hosts the eight questions and the matches (components/finder-v2). */
export default async function FinderPage() {
    return (
        <Look page="home" tone="violet" className="pb-10 lg:pb-16">
            <FinderV2 base="/finder" count={await publishedCount()} />
        </Look>
    );
}
