/**
 * Affiliate programmes, in one place.
 *
 * Tracking IDs are public (they end up in every link we render), so they live here in
 * code rather than in env vars. Changing a programme = editing this file.
 */

/** Amazon Associates tag. Applied by lib/affiliate.ts to every Amazon link. */
export const AMAZON_AFFILIATE_TAG = 'theretrocircu-20';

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
