"use server";

/**
 * Everything that puts a buy path on a console: Amazon ASINs, vendor links, and the
 * approval queue for the imported console_links rows, which default to unapproved and
 * render nowhere until someone greenlights them at /admin/revenue.
 */

import { createClient } from "../../lib/supabase/server";
import { revalidatePath } from "next/cache";
import { revalidateCatalogueCollections } from "../../lib/revalidate-console";
import { aliexpressApiReady, aliexpressItemId, generateAliExpressLinks, isOwnAliExpressShortLink } from "../../lib/aliexpress";

export interface AsinRow {
    variant_id: string;
    variant_name: string | null;
    amazon_asin: string | null;
    console_slug: string;
    console_name: string;
    brand: string | null;
    status: string;
}

/** Admin: set or clear a variant's Amazon ASIN. */
export const setVariantAsin = async (
    variantId: string,
    asin: string | null
): Promise<{ success: boolean; message?: string }> => {
    const clean = asin?.trim().toUpperCase() || null;
    // Amazon ASINs are 10 alphanumeric characters. Rejecting anything else here stops a
    // pasted URL or partial code from silently producing a dead product link.
    if (clean && !/^[A-Z0-9]{10}$/.test(clean)) {
        return { success: false, message: 'ASIN must be exactly 10 letters or digits.' };
    }
    try {
        const supabase = await createClient();
        const { error } = await supabase
            .from('console_variants')
            .update({ amazon_asin: clean })
            .eq('id', variantId);
        if (error) return { success: false, message: error.message };

        const { data: v } = await supabase
            .from('console_variants')
            .select('consoles!inner(slug, status)')
            .eq('id', variantId)
            .maybeSingle();
        const c: any = (v as any)?.consoles;
        // Buy paths render on the arena bar and the buying guides as well as the
        // console page, so the ranked collections have to go stale with it.
        if (c?.status === 'published' && c.slug) {
            revalidatePath(`/consoles/${c.slug}`);
            revalidateCatalogueCollections();
        }

        return { success: true };
    } catch (e: any) {
        return { success: false, message: e.message };
    }
};

/** Admin: attach a vendor link to a console. */
export const addConsoleVendorLink = async (
    consoleId: string,
    url: string,
    label: string
): Promise<{ success: boolean; message?: string; link?: LinkReviewRow }> => {
    const clean = url.trim();
    if (!/^https?:\/\/\S+$/i.test(clean)) {
        return { success: false, message: 'Enter a full http(s) URL.' };
    }
    // The sheets arrived carrying other people's affiliate IDs. Refuse to store one rather
    // than silently hand our outbound clicks to somebody else's account.
    // Exception: AliExpress Portals short links (s.click.aliexpress.com/e/_xxx). Portals has
    // no deep-link pattern we can apply ourselves, so the owner makes these in the Portals
    // link generator and pastes them here by hand. The sheets never contained them.
    const ownAliExpressLink = isOwnAliExpressShortLink(clean);
    if (!ownAliExpressLink && (
        /[?&](tag|aff|affiliate_id|clickid|irclickid|custlinkid|pubid|publisher)=/i.test(clean)
        || /(s\.click\.aliexpress|rover\.ebay|affiliate-transfer|amzn\.to)/i.test(clean))) {
        return {
            success: false,
            message: 'That URL carries affiliate tracking. Paste the plain product URL — the site adds our own tag.',
        };
    }

    // A plain AliExpress product link is converted to our tracked link on the way in, when
    // the Affiliates API is set up. If the API is down the plain link is stored and the
    // "Tag AliExpress links" sweep at /admin/revenue picks it up later.
    let toStore = clean;
    const itemId = aliexpressItemId(clean);
    if (itemId && aliexpressApiReady()) {
        try {
            const tagged = (await generateAliExpressLinks([itemId])).get(itemId);
            if (tagged) toStore = tagged;
        } catch (e: any) {
            console.error('[API] addConsoleVendorLink AliExpress convert:', e?.message);
        }
    }

    try {
        const supabase = await createClient();
        const { data: last } = await supabase
            .from('console_links')
            .select('sort_order')
            .eq('console_id', consoleId)
            .order('sort_order', { ascending: false })
            .limit(1)
            .maybeSingle();

        const { data: row, error } = await supabase.from('console_links').insert([{
            console_id: consoleId,
            kind: 'vendor',
            url: toStore,
            label: label.trim() || null,
            sort_order: (last?.sort_order ?? -1) + 1,
            // Typed in by hand, so it is approved by the act of adding it. Only the
            // spreadsheet import lands unapproved.
            approved: true,
            approved_at: new Date().toISOString(),
        }]).select('id, kind, url, label, approved').single();
        if (error) return { success: false, message: error.message };

        const { data: c } = await supabase
            .from('consoles')
            .select('slug, status')
            .eq('id', consoleId)
            .maybeSingle();
        // Buy paths render on the arena bar and the buying guides as well as the
        // console page, so the ranked collections have to go stale with it.
        if (c?.status === 'published' && c.slug) {
            revalidatePath(`/consoles/${c.slug}`);
            revalidateCatalogueCollections();
        }
        return { success: true, link: row ? { ...row, domain: domainOf(row.url) } as LinkReviewRow : undefined };
    } catch (e: any) {
        return { success: false, message: e.message };
    }
};

/* ---------------------------------------------------------------------------
 * LINK REVIEW
 *
 * Every console_links row arrived with a spreadsheet import: 821 video reviews pointing
 * at other people's channels, 433 vendor links, 78 written reviews. None of it was
 * chosen. The public pages now render only what someone has greenlit, and this is where
 * the greenlighting happens.
 * ------------------------------------------------------------------------- */

export interface LinkReviewRow {
    id: string;
    kind: string;
    url: string;
    label: string | null;
    approved: boolean;
    domain: string;
}

const domainOf = (url: string): string => {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return '—'; }
};

/** Greenlight or pull one link. Revalidates the console page when it is live. */
/**
 * Every link on one console, for the buy-path panel in its editor.
 *
 * The three commerce screens are catalogue-wide sweeps — they answer "which of the 462
 * consoles still needs work". This answers "what does THIS console have", which is the
 * question you actually have while editing one, and which nothing could answer before.
 */
export const fetchConsoleLinks = async (consoleId: string): Promise<LinkReviewRow[]> => {
    try {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('console_links')
            .select('id, kind, url, label, approved, sort_order')
            .eq('console_id', consoleId)
            .order('approved', { ascending: false })
            .order('sort_order', { ascending: true });
        if (error) throw error;

        return (data ?? []).map((l: any) => ({
            id: l.id,
            kind: l.kind,
            url: l.url,
            label: l.label,
            approved: Boolean(l.approved),
            domain: domainOf(l.url),
        }));
    } catch (e: any) {
        console.error('[API] fetchConsoleLinks error:', e?.message ?? e);
        return [];
    }
};

export const setLinkApproval = async (
    linkId: string,
    approved: boolean,
): Promise<{ success: boolean; message?: string; url?: string }> => {
    try {
        const supabase = await createClient();
        const { data: link, error: fetchError } = await supabase
            .from('console_links')
            .select('console_id, url')
            .eq('id', linkId)
            .single();
        if (fetchError) return { success: false, message: fetchError.message };

        // Approving a plain AliExpress link (from the old spreadsheet import) is the moment
        // it starts showing, so tag it then.
        const update: Record<string, unknown> = { approved, approved_at: approved ? new Date().toISOString() : null };
        if (approved) {
            const tagged = await tagAliExpressUrl(link.url);
            if (tagged) update.url = tagged;
        }

        const { error } = await supabase
            .from('console_links')
            .update(update)
            .eq('id', linkId);
        if (error) return { success: false, message: error.message };

        const { data: c } = await supabase
            .from('consoles').select('slug, status').eq('id', link.console_id).maybeSingle();
        // Buy paths render on the arena bar and the buying guides as well as the
        // console page, so the ranked collections have to go stale with it.
        if (c?.status === 'published' && c.slug) {
            revalidatePath(`/consoles/${c.slug}`);
            revalidateCatalogueCollections();
        }
        return { success: true, url: (update.url as string | undefined) ?? link.url };
    } catch (e: any) {
        return { success: false, message: e.message };
    }
};

/* ---------------------------------------------------------------------------
 * ALIEXPRESS TAGGING
 * ------------------------------------------------------------------------- */

/** Our tracked link for a plain AliExpress product URL, or null (not AliExpress, API off or failed). */
async function tagAliExpressUrl(url: string): Promise<string | null> {
    const id = aliexpressItemId(url);
    if (!id || !aliexpressApiReady()) return null;
    try {
        return (await generateAliExpressLinks([id])).get(id) ?? null;
    } catch (e: any) {
        console.error('[API] AliExpress tag on approve:', e?.message);
        return null;
    }
}
