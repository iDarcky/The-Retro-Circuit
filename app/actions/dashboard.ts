'use server';

import { createClient } from '../../lib/supabase/server';

/* Status changes made from the hub and the console list, behind an admin check. */

/** Flip a console from Upcoming to Released once its date has passed, and purge the
 *  static pages that show the badge. */
export async function markConsoleReleased(id: string): Promise<{ success: boolean; message?: string }> {
    try {
        const supabase = await createClient();

        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', (await supabase.auth.getUser()).data.user?.id ?? '')
            .single();
        if (profile?.role !== 'admin') return { success: false, message: 'Not authorised.' };

        const { error } = await supabase
            .from('consoles')
            .update({ release_status: 'released' })
            .eq('id', id);
        if (error) throw error;

        const { revalidatePath } = await import('next/cache');
        const { data: c } = await supabase.from('consoles').select('slug').eq('id', id).single();
        if (c?.slug) revalidatePath(`/consoles/${c.slug}`);
        revalidatePath('/consoles');
        revalidatePath('/admin');

        return { success: true };
    } catch (e: any) {
        return { success: false, message: e?.message ?? 'Update failed.' };
    }
}

/** Publish several consoles at once from the index. Each goes through updateConsole so
 *  the publish path — sitemap revalidation, IndexNow — runs exactly as it does for one. */
export async function bulkSetConsoleStatus(
    ids: string[],
    status: 'draft' | 'review' | 'published' | 'archived',
): Promise<{ success: boolean; updated: number; failed: string[]; message?: string }> {
    const failed: string[] = [];
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();
        const { data: profile } = await supabase
            .from('profiles').select('role').eq('id', user?.id ?? '').single();
        if (profile?.role !== 'admin') return { success: false, updated: 0, failed: ids, message: 'Not authorised.' };

        // Sequential rather than parallel: each publish revalidates paths and may ping
        // IndexNow, and a burst of those is worse than a slightly slower loop.
        const { updateConsole } = await import('./consoles');
        let updated = 0;
        for (const id of ids) {
            const res = await updateConsole(id, { status } as any);
            if (res.success) updated += 1; else failed.push(id);
        }

        const { revalidatePath } = await import('next/cache');
        revalidatePath('/admin');
        revalidatePath('/admin/consoles');

        return { success: failed.length === 0, updated, failed };
    } catch (e: any) {
        return { success: false, updated: 0, failed: ids, message: e?.message ?? 'Bulk update failed.' };
    }
}
