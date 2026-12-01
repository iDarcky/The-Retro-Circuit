'use server';

/* "Suggest a fix" reports: visitors flag wrong or missing data on a console or brand
 * page, and the admin works through them at /admin/reports.
 *
 * The insert goes through the anon client, so the public pages stay static and the
 * table's RLS (insert-only for the public, everything for admins) is what guards it.
 * Spam is handled here in layers: a hidden honeypot field, a minimum fill time, a cap
 * on links, and the shared form rate limit when Upstash is configured. */

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { supabaseAnon } from '@/lib/supabase/anon';
import { createClient } from '@/lib/supabase/server';
import { formRateLimit, getIp } from '@/lib/rate-limit';

export type ReportStatus = 'new' | 'fixed' | 'dismissed';

export type ErrorReport = {
    id: number;
    created_at: string;
    target_type: 'console' | 'brand';
    target_id: string | null;
    target_slug: string;
    target_name: string | null;
    variant_name: string | null;
    field: string;
    problem: string;
    suggested_fix: string | null;
    source_url: string | null;
    email: string | null;
    status: ReportStatus;
    admin_note: string | null;
    resolved_at: string | null;
};

const optional = (max: number) =>
    z.string().trim().max(max).optional().transform((v) => (v ? v : null));

const ReportSchema = z.object({
    targetType: z.enum(['console', 'brand']),
    targetId: z.string().uuid().optional().nullable(),
    targetSlug: z.string().trim().min(1).max(200),
    targetName: optional(200),
    variantName: optional(200),
    field: z.string().trim().min(1).max(80),
    problem: z.string().trim().min(5, 'Tell us a little more about what is wrong.').max(2000),
    suggestedFix: optional(500),
    sourceUrl: optional(500).refine((v) => !v || /^https?:\/\/\S+$/i.test(v), 'The source should be a link starting with http.'),
    email: optional(200).refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'That email does not look right.'),
    // Spam traps: a field people never see, and when the form was opened.
    website: z.string().optional(),
    openedAt: z.number(),
});

export type ReportInput = z.input<typeof ReportSchema>;

const MIN_FILL_MS = 3000;
const LINK = /https?:\/\/|www\./gi;

export async function submitErrorReport(input: ReportInput): Promise<{ ok: boolean; message: string }> {
    const parsed = ReportSchema.safeParse(input);
    if (!parsed.success) {
        return { ok: false, message: parsed.error.issues[0]?.message ?? 'Please check the form.' };
    }
    const d = parsed.data;

    // Bots fill every field and submit instantly. Pretend it worked so they learn nothing.
    if (d.website || Date.now() - d.openedAt < MIN_FILL_MS) {
        return { ok: true, message: 'Thanks, we got it.' };
    }
    const links = `${d.problem} ${d.suggestedFix ?? ''}`.match(LINK)?.length ?? 0;
    if (links > 2) {
        return { ok: false, message: 'Please put the source in the source field, one link is enough.' };
    }

    if (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL) {
        try {
            const { success } = await formRateLimit.limit(`report:${await getIp()}`);
            if (!success) return { ok: false, message: 'Too many reports in a short time. Please try again in a minute.' };
        } catch (e) {
            // A rate limiter outage should not block a genuine report.
            console.warn('[error-reports] rate limit unavailable', e);
        }
    }

    const { error } = await supabaseAnon.from('error_reports').insert({
        target_type: d.targetType,
        target_id: d.targetId ?? null,
        target_slug: d.targetSlug,
        target_name: d.targetName,
        variant_name: d.variantName,
        field: d.field,
        problem: d.problem,
        suggested_fix: d.suggestedFix,
        source_url: d.sourceUrl,
        email: d.email,
    });

    if (error) {
        console.error('[error-reports] insert failed', error.message);
        return { ok: false, message: 'Something went wrong. Please try again.' };
    }
    return { ok: true, message: 'Thanks, we got it.' };
}

/* ---------- Admin ---------- */

export async function fetchErrorReports(): Promise<ErrorReport[]> {
    const supabase = await createClient();
    const { data, error } = await supabase
        .from('error_reports')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500);
    if (error) {
        console.error('[error-reports] fetch failed', error.message);
        return [];
    }
    return (data ?? []) as ErrorReport[];
}

export async function countNewErrorReports(): Promise<number> {
    const supabase = await createClient();
    const { count } = await supabase
        .from('error_reports')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'new');
    return count ?? 0;
}

export async function updateErrorReport(id: number, status: ReportStatus, adminNote?: string | null) {
    if (!['new', 'fixed', 'dismissed'].includes(status)) throw new Error('Bad status');
    const supabase = await createClient();
    const patch: Record<string, unknown> = {
        status,
        resolved_at: status === 'new' ? null : new Date().toISOString(),
    };
    if (adminNote !== undefined) patch.admin_note = adminNote?.trim() ? adminNote.trim().slice(0, 1000) : null;

    // RLS lets only admins update, so a non-admin call fails here rather than silently.
    const { error, count } = await supabase
        .from('error_reports')
        .update(patch, { count: 'exact' })
        .eq('id', id);
    if (error) throw new Error(error.message);
    if (!count) throw new Error('Not allowed, or the report no longer exists.');

    revalidatePath('/admin/reports');
    return { ok: true };
}
