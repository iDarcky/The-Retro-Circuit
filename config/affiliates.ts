/**
 * Affiliate programmes, in one place.
 *
 * Tracking IDs are public (they end up in every link we render), so they live here in
 * code rather than in env vars. Changing a programme = editing this file.
 */

/** Amazon Associates tag (US, amazon.com). Applied by lib/affiliate.ts to every Amazon link. */
export const AMAZON_AFFILIATE_TAG = 'trc001-20';

/**
 * Amazon stores outside the US. Each country is a separate Associates sign-up with its
 * own tag. A store with `tag: null` is switched off: visitors from that country keep
 * going to amazon.com, exactly as before.
 *
 * As soon as ONE store here has a tag, Amazon buy buttons go through /go/amazon, which
 * reads the visitor's country (Vercel's geo header) and sends them to their own store.
 * Countries not listed here, and switched-off ones, still land on amazon.com.
 */
export interface AmazonStore {
  /** e.g. 'amazon.co.uk' */
  domain: string;
  /** Associates tag for that store, e.g. 'trc001-21'. null = off. */
  tag: string | null;
}

export const AMAZON_STORES: Record<string, AmazonStore> = {
  // Country code (ISO 3166, as Vercel reports it) -> store
  GB: { domain: 'amazon.co.uk', tag: null },
  DE: { domain: 'amazon.de', tag: null },
  AT: { domain: 'amazon.de', tag: null }, // Austria shops on amazon.de; same tag as DE
  CA: { domain: 'amazon.ca', tag: null },
  FR: { domain: 'amazon.fr', tag: null },
  IT: { domain: 'amazon.it', tag: null },
  ES: { domain: 'amazon.es', tag: null },
  NL: { domain: 'amazon.nl', tag: null },
};

/**
 * AliExpress Portals tracking ID. Public like the Amazon tag. Used by lib/aliexpress.ts,
 * which converts plain AliExpress product links into tracked ones through the Affiliates
 * API (keys in the ALIEXPRESS_APP_KEY / ALIEXPRESS_APP_SECRET env vars). null = off.
 */
export const ALIEXPRESS_TRACKING_ID: string | null = 'theretrocircuit';

export interface ShopProgramme {
  /** Shop name, for comments and debugging. */
  name: string;
  /** Hostnames this programme covers. */
  hosts: RegExp;
  /**
   * How to turn a plain product URL into a tracked one. `{url}` is replaced by the
   * product URL, URL-encoded. null = programme not set up yet: links stay plain and
   * earn nothing, exactly as before.
   *
   * Most networks give a "deep link" of this shape. Examples (fill in the real one
   * from the programme's link tool, do not guess):
   *   AliExpress Portals: 'https://s.click.aliexpress.com/deep_link.htm?aff_short_key=YOUR_KEY&dl_target_url={url}'
   *   Admitad:            'https://ad.admitad.com/g/YOUR_ID/?ulp={url}'
   */
  deepLink: string | null;
}

export const SHOP_PROGRAMMES: ShopProgramme[] = [
  { name: 'AliExpress', hosts: /(^|\.)aliexpress\.(com|us)$/i, deepLink: null },
];
