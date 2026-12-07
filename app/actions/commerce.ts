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

/** Admin: every variant with its ASIN, published devices first — the backfill worklist. */
export const fetchAsinWorklist = async (): Promise<AsinRow[]> => {
    try {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('console_variants')
            .select('id, variant_name, amazon_asin, consoles!inner(slug, name, status, release_status, manufacturer:manufacturer_id(name))')
            // Same rule as the buy-path queue: a discontinued device has nothing to sell,
            // so a missing ASIN is the right answer rather than an outstanding task.
            .neq('consoles.release_status', 'discontinued')
            .order('variant_name');

        if (error) { console.error('[API] fetchAsinWorklist:', error.message); return []; }

        return (data || []).map((v: any) => ({
            variant_id: v.id,
            variant_name: v.variant_name,
            amazon_asin: v.amazon_asin,
            console_slug: v.consoles?.slug,
            console_name: v.consoles?.name,
            brand: v.consoles?.manufacturer?.name ?? null,
            status: v.consoles?.status,
        }));
    } catch (e: any) {
        console.error('[API] fetchAsinWorklist exception:', e?.message);
        return [];
    }
};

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

// --- Buy-link worklist -------------------------------------------------------------

export interface BuyLinkRow {
    console_id: string;
    slug: string;
    name: string;
    brand: string | null;
    status: string;
    has_asin: boolean;
    vendor_count: number;
}

/**
 * Admin: published consoles first, worst-off first — the ones with no buy path at all.
 *
 * The spreadsheet import attached 1,332 vendor links, but every one landed on a DRAFT
 * console. None of the published pages gained a buy path from it, so this list is how the
 * live pages get one.
 */
export const fetchBuyLinkWorklist = async (): Promise<BuyLinkRow[]> => {
    try {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('consoles')
            .select(`id, slug, name, status, release_status,
                     manufacturer:manufacturer_id(name),
                     console_links(id, kind),
                     console_variants(amazon_asin)`)
            // A discontinued device has nothing to sell, so a missing buy path is the
            // correct state, not a gap. Eleven of the fifty-two published consoles with
            // no buy path are discontinued; listing them made the backlog look a quarter
            // bigger than it is and buried the ones worth acting on. The dashboard has
            // always excluded them — this is the query that disagreed with it.
            .neq('release_status', 'discontinued');

        if (error) { console.error('[API] fetchBuyLinkWorklist:', error.message); return []; }

        const rows: BuyLinkRow[] = (data || []).map((c: any) => ({
            console_id: c.id,
            slug: c.slug,
            name: c.name,
            brand: c.manufacturer?.name ?? null,
            status: c.status,
            has_asin: (c.console_variants || []).some((v: any) => !!v.amazon_asin),
            vendor_count: (c.console_links || []).filter((l: any) => l.kind === 'vendor').length,
        }));

        // Published-and-empty is the only group costing money today; everything else follows.
        const rank = (r: BuyLinkRow) =>
            r.status === 'published' && !r.has_asin && r.vendor_count === 0 ? 0
            : r.status === 'published' ? 1
            : 2;
        return rows.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
    } catch (e: any) {
        console.error('[API] fetchBuyLinkWorklist exception:', e?.message);
        return [];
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

export interface LinkReviewConsole {
    id: string;
    name: string;
    slug: string;
    status: string;
    brand: string;
    links: LinkReviewRow[];
    approvedCount: number;
}

const domainOf = (url: string): string => {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return '—'; }
};

/**
 * Every console that has imported links, with the links themselves.
 *
 * Published consoles first, then most links: the pages that are live and showing nothing
 * are the ones worth triaging first.
 */
export const fetchLinkReview = async (): Promise<LinkReviewConsole[]> => {
    try {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('consoles')
            .select(`
                id, name, slug, status,
                manufacturer:manufacturer(name),
                console_links(id, kind, url, label, approved, sort_order)
            `)
            .order('name');
        if (error) throw error;

        const rows: LinkReviewConsole[] = (data || [])
            .map((c: any) => {
                const mfg = Array.isArray(c.manufacturer) ? c.manufacturer[0] : c.manufacturer;
                const links: LinkReviewRow[] = (c.console_links || [])
                    .sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
                    .map((l: any) => ({
                        id: l.id,
                        kind: String(l.kind),
                        url: l.url,
                        label: l.label,
                        approved: Boolean(l.approved),
                        domain: domainOf(l.url),
                    }));
                return {
                    id: c.id,
                    name: c.name,
                    slug: c.slug,
                    status: c.status ?? 'draft',
                    brand: mfg?.name ?? '',
                    links,
                    approvedCount: links.filter(l => l.approved).length,
                };
            })
            .filter(c => c.links.length > 0);

        const rank = (s: string) => (s === 'published' ? 0 : s === 'review' ? 1 : 2);
        rows.sort((a, b) => rank(a.status) - rank(b.status) || b.links.length - a.links.length);
        return rows;
    } catch (e: any) {
        console.error('[API] fetchLinkReview error:', e?.message ?? e);
        return [];
    }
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
): Promise<{ success: boolean; message?: string }> => {
    try {
        const supabase = await createClient();
        const { data: link, error: fetchError } = await supabase
            .from('console_links')
            .select('console_id')
            .eq('id', linkId)
            .single();
        if (fetchError) return { success: false, message: fetchError.message };

        const { error } = await supabase
            .from('console_links')
            .update({ approved, approved_at: approved ? new Date().toISOString() : null })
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
        return { success: true };
    } catch (e: any) {
        return { success: false, message: e.message };
    }
};

/** Approve or pull every link on one console at once. */
export const setConsoleLinksApproval = async (
    consoleId: string,
    approved: boolean,
    kind?: string,
): Promise<{ success: boolean; message?: string }> => {
    try {
        const supabase = await createClient();
        let q = supabase
            .from('console_links')
            .update({ approved, approved_at: approved ? new Date().toISOString() : null })
            .eq('console_id', consoleId);
        if (kind) q = q.eq('kind', kind);
        const { error } = await q;
        if (error) return { success: false, message: error.message };

        const { data: c } = await supabase
            .from('consoles').select('slug, status').eq('id', consoleId).maybeSingle();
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

/* ---------------------------------------------------------------------------
 * ALIEXPRESS TAGGING
 * ------------------------------------------------------------------------- */

/** Admin: how many stored AliExpress links are still plain (earn nothing). */
export const countUntaggedAliExpressLinks = async (): Promise<number> => {
    try {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('console_links')
            .select('url')
            .ilike('url', '%aliexpress.%/item/%');
        if (error) return 0;
        return (data || []).filter((r: any) => aliexpressItemId(r.url)).length;
    } catch {
        return 0;
    }
};

/**
 * Admin: convert every plain AliExpress product link in console_links into our tracked
 * link, in place. Approval is left as it was. Links the API can't convert (delisted or
 * not in the programme) stay plain and are counted as skipped.
 */
export const tagAliExpressLinks = async (): Promise<{ success: boolean; message: string; tagged?: number; skipped?: number }> => {
    if (!aliexpressApiReady()) {
        return { success: false, message: 'The AliExpress API is not set up yet (keys in Vercel and tracking ID in config).' };
    }
    try {
        const supabase = await createClient();
        const { data: rows, error } = await supabase
            .from('console_links')
            .select('id, url, console_id')
            .ilike('url', '%aliexpress.%/item/%');
        if (error) return { success: false, message: error.message };

        const plain = (rows || [])
            .map((r: any) => ({ ...r, itemId: aliexpressItemId(r.url) }))
            .filter((r: any) => r.itemId);
        if (plain.length === 0) return { success: true, message: 'Every AliExpress link is already tagged.', tagged: 0, skipped: 0 };

        const links = await generateAliExpressLinks(plain.map((r: any) => r.itemId));

        let tagged = 0;
        const touched = new Set<string>();
        for (const r of plain) {
            const link = links.get(r.itemId);
            if (!link) continue;
            const { error: upErr } = await supabase.from('console_links').update({ url: link }).eq('id', r.id);
            if (upErr) return { success: false, message: `Stopped after ${tagged}: ${upErr.message}`, tagged };
            tagged++;
            touched.add(r.console_id);
        }

        if (touched.size > 0) {
            const { data: cs } = await supabase
                .from('consoles').select('slug, status').in('id', Array.from(touched));
            let anyPublished = false;
            for (const c of cs || []) {
                if (c.status === 'published' && c.slug) { revalidatePath(`/consoles/${c.slug}`); anyPublished = true; }
            }
            if (anyPublished) revalidateCatalogueCollections();
        }
        const skipped = plain.length - tagged;
        return {
            success: true,
            message: `Tagged ${tagged} link${tagged === 1 ? '' : 's'}.` + (skipped ? ` ${skipped} couldn't be converted (product gone or not in the programme).` : ''),
            tagged,
            skipped,
        };
    } catch (e: any) {
        return { success: false, message: e.message };
    }
};
