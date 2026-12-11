/**
 * Amazon affiliate link helpers.
 *
 * Single source of truth for the associate tag and URL shapes so every surface
 * (console detail, finder results, best-of pages) earns consistently.
 */

import { AMAZON_AFFILIATE_TAG, AMAZON_STORES, SHOP_PROGRAMMES } from '../config/affiliates';

// The tag itself lives in config/affiliates.ts with the other programmes.
export { AMAZON_AFFILIATE_TAG };

/**
 * Wrap a non-Amazon shop URL in that shop's affiliate deep link, when we have a
 * programme for it (config/affiliates.ts). Anything else comes back unchanged, so
 * calling this on every outbound shop link is always safe.
 */
export function withAffiliate(url: string): string {
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return url;
  }
  const programme = SHOP_PROGRAMMES.find(p => p.hosts.test(host));
  if (!programme?.deepLink) return url;
  return programme.deepLink.replace('{url}', encodeURIComponent(url));
}

/** True once at least one non-US Amazon store has a tag (config/affiliates.ts). */
export const AMAZON_COUNTRY_ROUTING = Object.values(AMAZON_STORES).some(s => !!s.tag);

/** amazon.com product link with our US tag. Also what structured data uses. */
export function amazonComProductUrl(asin: string): string {
  return `https://www.amazon.com/dp/${encodeURIComponent(asin)}?tag=${AMAZON_AFFILIATE_TAG}`;
}

/** amazon.com search link with our US tag. */
export function amazonComSearchUrl(query: string): string {
  return `https://www.amazon.com/s?k=${encodeURIComponent(query)}&tag=${AMAZON_AFFILIATE_TAG}`;
}

/** Link through /go/amazon, which picks the visitor's own Amazon store. */
function countryRoutedUrl(params: { asin?: string; q?: string }): string {
  const sp = new URLSearchParams();
  if (params.asin) sp.set('asin', params.asin);
  if (params.q) sp.set('q', params.q);
  return `/go/amazon?${sp.toString()}`;
}

/**
 * Product link. Highest converting — use whenever a variant has an ASIN.
 * `query` (the product name) is what non-US visitors get searched for on their own
 * store, because these devices often have a different ASIN, or none, outside the US.
 */
export function getAmazonProductUrl(asin: string, query?: string): string {
  return AMAZON_COUNTRY_ROUTING ? countryRoutedUrl({ asin, q: query }) : amazonComProductUrl(asin);
}

/** Search fallback for devices without an ASIN, so the buy path still earns. */
export function getAmazonSearchUrl(query: string): string {
  return AMAZON_COUNTRY_ROUTING ? countryRoutedUrl({ q: query }) : amazonComSearchUrl(query);
}

/**
 * Where /go/amazon sends a visitor from `country`. US, unlisted and switched-off
 * countries get amazon.com with the US tag. Other stores get a search for the product
 * name, since the US ASIN may not exist there.
 */
export function amazonUrlForCountry(country: string | null, asin: string | null, query: string | null): string {
  const store = country ? AMAZON_STORES[country.toUpperCase()] : undefined;
  if (store?.tag && query) {
    return `https://www.${store.domain}/s?k=${encodeURIComponent(query)}&tag=${encodeURIComponent(store.tag)}`;
  }
  if (asin) return amazonComProductUrl(asin);
  return amazonComSearchUrl(query || 'retro handheld');
}

/**
 * Best available affiliate URL for a device: direct product link when an ASIN is
 * known, otherwise a search for the product name. Returns null when neither is possible.
 */
export function getBuyUrl(opts: { asin?: string | null; name?: string | null; manufacturer?: string | null }): string | null {
  const query = [opts.manufacturer, opts.name].filter(Boolean).join(' ').trim();
  const asin = validAsin(opts.asin);
  if (asin) return getAmazonProductUrl(asin, query || undefined);
  return query ? getAmazonSearchUrl(query) : null;
}

/** Where a buy button should actually point, and how confident that link is. */
export interface BuyTarget {
  url: string;
  /** Retailer name for the button label, e.g. "Amazon", "AliExpress". */
  vendor: string;
  /**
   * `direct` is a known listing for this exact device, `search` is a query we hope
   * lands on it. The two deserve different visual weight: a search that returns
   * unrelated products is worse than an honest "no seller known".
   */
  confidence: 'direct' | 'search';
  /**
   * Set when the listing is not a new unit: Amazon Renewed (refurbished) or used. The
   * button then reads "Amazon (renewed)" so nobody expects a sealed console.
   */
  condition?: AmazonCondition;
}

/** Condition of the Amazon listing a variant's ASIN points to (console_variants.amazon_condition). */
export type AmazonCondition = 'renewed' | 'used';

/** 'renewed' / 'used' from the database value, or undefined for a new unit. */
export function amazonCondition(value: unknown): AmazonCondition | undefined {
  return value === 'renewed' || value === 'used' ? value : undefined;
}

/** Shop name with the condition, e.g. "Amazon (renewed)". */
export function shopName(s: Pick<BuyTarget, 'vendor' | 'condition'>): string {
  return s.condition ? `${s.vendor} (${s.condition})` : s.vendor;
}

/**
 * A usable ASIN from what is stored on a variant, or null. The admin only accepts
 * 10-character IDs now, but older rows can hold a whole link (one held an amzn.to short
 * link, which built amazon.com/dp/https%3A... and sent buyers to a dead page). A product
 * URL gives up its ASIN; anything else is ignored, so the button falls back to a search.
 */
export function validAsin(raw: string | null | undefined): string | null {
  const v = String(raw ?? '').trim();
  if (!v) return null;
  if (/^[A-Z0-9]{10}$/i.test(v)) return v.toUpperCase();
  return asinFromUrl(v);
}

/** ASIN inside an Amazon product URL (/dp/XXXXXXXXXX or /gp/product/XXXXXXXXXX). */
export function asinFromUrl(url: string): string | null {
  const m = url.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})(?=[/?#]|$)/i);
  return m ? m[1].toUpperCase() : null;
}

const VENDOR_LABELS: [RegExp, string][] = [
  [/amazon\./i, 'Amazon'],
  [/aliexpress\./i, 'AliExpress'],
  [/litnxt\./i, 'LITNXT'],
  [/droix\./i, 'DROIX'],
  [/ebay\./i, 'eBay'],
  [/banggood\./i, 'Banggood'],
];

export const vendorName = (url: string): string => {
  for (const [re, label] of VENDOR_LABELS) if (re.test(url)) return label;
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'retailer';
  }
};

/**
 * Pick the single best place to send a buyer.
 *
 * Order matters commercially. A real vendor listing beats an Amazon search, because
 * most of these devices are not sold on Amazon at all and a search for one returns
 * unrelated products. Amazon links are always rebuilt through getBuyUrl so the
 * affiliate tag is applied: the imported console_links rows carry no tag, and
 * rendering one directly earns nothing.
 */
export function pickBuyTarget(opts: {
  asin?: string | null;
  name?: string | null;
  manufacturer?: string | null;
  links?: { kind?: string | null; url?: string | null; label?: string | null; approved?: boolean | null }[] | null;
}): BuyTarget | null {
  const asin = validAsin(opts.asin);
  if (asin) {
    const query = [opts.manufacturer, opts.name].filter(Boolean).join(' ').trim();
    return { url: getAmazonProductUrl(asin, query || undefined), vendor: 'Amazon', confidence: 'direct' };
  }

  // Unapproved rows are import residue, not a chosen retailer, so they never become a
  // buy destination. See the approval gate on console_links.
  const vendors = (opts.links || []).filter(l => l.kind === 'vendor' && l.url && l.approved);
  if (vendors.length > 0) {
    // Prefer a non-Amazon listing: if we had an Amazon product we would have an ASIN.
    const pick = vendors.find(l => !/amazon\./i.test(l.url!)) ?? vendors[0];
    const isAmazon = /amazon\./i.test(pick.url!);
    const url = isAmazon
      ? getBuyUrl({ name: opts.name, manufacturer: opts.manufacturer }) ?? pick.url!
      : withAffiliate(pick.url!);
    // vendorName from the shop's own URL: a deep link's host is the network, not the shop.
    return { url, vendor: vendorName(pick.url!), confidence: 'direct' };
  }

  const search = getBuyUrl({ name: opts.name, manufacturer: opts.manufacturer });
  return search ? { url: search, vendor: 'Amazon', confidence: 'search' } : null;
}

type ShopLinkRow = { kind?: string | null; url?: string | null; label?: string | null; approved?: boolean | null };

/**
 * Every shop to show for a device, in a fixed order: Amazon, then AliExpress. The two
 * get equal buttons (owner, 2026-12-07), so neither is "the" buy link.
 *
 * - Amazon: the ASIN's product page, or a tagged search when an approved Amazon link
 *   exists without an ASIN.
 * - AliExpress: the approved AliExpress link (Portals s.click links already carry our ID;
 *   plain product URLs go through withAffiliate).
 * - Neither: the first other approved shop, else an Amazon search, as pickBuyTarget did.
 *   There is no AliExpress search fallback because a search URL can't carry our tag.
 */
export function pickShops(opts: {
  asin?: string | null;
  /** console_variants.amazon_condition of the variant the ASIN belongs to. */
  condition?: string | null;
  name?: string | null;
  manufacturer?: string | null;
  links?: ShopLinkRow[] | null;
  /**
   * Discontinued consoles only get listings someone picked by hand (an ASIN or an approved
   * link), usually Amazon Renewed. Never a search: a search for a dead console returns its
   * successor or junk.
   */
  discontinued?: boolean;
}): BuyTarget[] {
  const query = [opts.manufacturer, opts.name].filter(Boolean).join(' ').trim();
  const vendors = (opts.links || []).filter(l => l.kind === 'vendor' && l.url && l.approved);
  const shops: BuyTarget[] = [];

  const amazonLink = vendors.find(l => /amazon\./i.test(l.url!));
  const linkAsin = amazonLink ? asinFromUrl(amazonLink.url!) : null;
  const asin = validAsin(opts.asin);
  if (asin) {
    shops.push({ url: getAmazonProductUrl(asin, query || undefined), vendor: 'Amazon', confidence: 'direct', condition: amazonCondition(opts.condition) });
  } else if (linkAsin) {
    // An approved Amazon product link without an ASIN on the variant: use the product it
    // points to (with our tag) rather than a search. Its own URL says if it is refurbished.
    const condition: AmazonCondition | undefined = /renewed|refurbished/i.test(amazonLink!.url!) ? 'renewed' : undefined;
    shops.push({ url: getAmazonProductUrl(linkAsin, query || undefined), vendor: 'Amazon', confidence: 'direct', condition });
  } else if (amazonLink && !opts.discontinued) {
    const url = getBuyUrl({ name: opts.name, manufacturer: opts.manufacturer });
    if (url) shops.push({ url, vendor: 'Amazon', confidence: 'direct' });
  }

  const ali = vendors.find(l => /aliexpress\./i.test(l.url!));
  if (ali) shops.push({ url: withAffiliate(ali.url!), vendor: 'AliExpress', confidence: 'direct' });

  if (shops.length > 0) return shops;

  const other = vendors.find(l => !/amazon\./i.test(l.url!));
  if (other) return [{ url: withAffiliate(other.url!), vendor: vendorName(other.url!), confidence: 'direct' }];

  if (opts.discontinued) return [];
  const search = query ? getAmazonSearchUrl(query) : null;
  return search ? [{ url: search, vendor: 'Amazon', confidence: 'search' }] : [];
}
