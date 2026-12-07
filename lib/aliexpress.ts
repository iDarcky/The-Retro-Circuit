/**
 * AliExpress Affiliates API: turns plain product links into our tracked links.
 *
 * AliExpress Portals has no deep-link pattern we could apply to a URL ourselves (its links
 * are opaque short codes like https://s.click.aliexpress.com/e/_c4CsZq8d), so every
 * product link has to be converted once through `aliexpress.affiliate.link.generate`.
 *
 * Server only: it signs requests with ALIEXPRESS_APP_SECRET (Vercel env var). The app key
 * lives next to it in ALIEXPRESS_APP_KEY; the tracking ID is public and sits in
 * config/affiliates.ts.
 */

import { createHmac } from 'crypto';
import { ALIEXPRESS_TRACKING_ID } from '../config/affiliates';

const ENDPOINT = 'https://api-sg.aliexpress.com/sync';
const METHOD = 'aliexpress.affiliate.link.generate';
/** The API takes a comma-separated list; keep batches small so one bad URL costs little. */
const BATCH = 20;

/** A plain AliExpress product page we know how to convert: .../item/<id>.html or .../i/<id>.html */
const ITEM_RE = /^https?:\/\/([a-z]+\.)?aliexpress\.(com|us)\/(?:item|i)\/(\d+)\.html/i;

/**
 * aliexpress.us (and some /i/ links) show a different id for the same product: the global
 * id plus 2^51. 3256806634518300 on .us is 1005006820833052 on .com (checked by opening
 * it). The Affiliates API only knows the global id, so we map back before converting.
 */
const US_OFFSET = BigInt(2) ** BigInt(51);
function globalId(id: string): string {
    // Only the 3256... range is known to be shifted; leave every other id alone.
    if (!/^3256\d{12}$/.test(id)) return id;
    return (BigInt(id) - US_OFFSET).toString();
}

export const isOwnAliExpressShortLink = (url: string): boolean =>
    /^https:\/\/s\.click\.aliexpress\.com\/e\/_[A-Za-z0-9]+\/?$/i.test(url.trim());

/** The product id of a plain AliExpress product URL, or null. */
export function aliexpressItemId(url: string): string | null {
    const m = url.trim().match(ITEM_RE);
    return m ? globalId(m[3]) : null;
}

/** The clean product URL we send to the API (no tracking or variant junk in the query). */
export const aliexpressItemUrl = (id: string) => `https://www.aliexpress.com/item/${id}.html`;

/** True when the env vars and tracking ID are all set, so conversion can run. */
export function aliexpressApiReady(): boolean {
    return !!(process.env.ALIEXPRESS_APP_KEY && process.env.ALIEXPRESS_APP_SECRET && ALIEXPRESS_TRACKING_ID);
}

function sign(params: Record<string, string>, secret: string): string {
    const base = Object.keys(params).sort().map(k => k + params[k]).join('');
    return createHmac('sha256', secret).update(base, 'utf8').digest('hex').toUpperCase();
}

async function generateBatch(urls: string[]): Promise<Map<string, string>> {
    const appKey = process.env.ALIEXPRESS_APP_KEY!;
    const secret = process.env.ALIEXPRESS_APP_SECRET!;
    const params: Record<string, string> = {
        app_key: appKey,
        method: METHOD,
        sign_method: 'sha256',
        timestamp: String(Date.now()),
        promotion_link_type: '0',
        source_values: urls.join(','),
        tracking_id: ALIEXPRESS_TRACKING_ID!,
    };
    params.sign = sign(params, secret);

    const res = await fetch(`${ENDPOINT}?${new URLSearchParams(params).toString()}`, { method: 'POST', cache: 'no-store' });
    const body: any = await res.json().catch(() => null);
    if (!res.ok || !body) throw new Error(`AliExpress API HTTP ${res.status}`);
    if (body.error_response) {
        throw new Error(`AliExpress API: ${body.error_response.msg || body.error_response.code || 'error'}`);
    }
    const result = body.aliexpress_affiliate_link_generate_response?.resp_result;
    if (!result || Number(result.resp_code) !== 200) {
        throw new Error(`AliExpress API: ${result?.resp_msg || 'unexpected response'}`);
    }
    let links = result.result?.promotion_links?.promotion_link ?? [];
    if (!Array.isArray(links)) links = [links];

    const out = new Map<string, string>();
    for (const l of links) {
        if (l?.source_value && typeof l.promotion_link === 'string' && /^https:\/\//.test(l.promotion_link)) {
            out.set(String(l.source_value), l.promotion_link);
        }
    }
    return out;
}

/**
 * Convert plain AliExpress product URLs to tracked links. Returns a map keyed by product
 * id. Ids the API could not convert (delisted, not in the affiliate programme) are simply
 * missing from the map; a failed batch throws.
 */
export async function generateAliExpressLinks(itemIds: string[]): Promise<Map<string, string>> {
    if (!aliexpressApiReady()) throw new Error('AliExpress API is not set up (env vars or tracking ID missing).');
    const unique = Array.from(new Set(itemIds));
    const byId = new Map<string, string>();
    for (let i = 0; i < unique.length; i += BATCH) {
        const ids = unique.slice(i, i + BATCH);
        const got = await generateBatch(ids.map(aliexpressItemUrl));
        for (const [source, link] of got) {
            const id = aliexpressItemId(source);
            if (id) byId.set(id, link);
        }
    }
    return byId;
}
