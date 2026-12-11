"use client";

import { useEffect } from "react";
import { getVia, isOwnerBrowser } from "@/lib/analytics/events";

// Only the live site counts. Previews and localhost would inflate the numbers.
const PRODUCTION_HOSTS = new Set(["theretrocircuit.com", "www.theretrocircuit.com"]);

// Shops we send buyers to. A link also counts as a shop link when it has rel="sponsored",
// which every buy button carries, so this list only catches the ones that don't.
const SHOP_HOSTS = /(^|\.)(amazon\.[a-z.]+|aliexpress\.(com|us)|s\.click\.aliexpress\.com|banggood\.com|geekbuying\.com|droix\.net|litnxt\.com|anbernic\.com|ayaneo\.com|goretroid\.com|ebay\.com|bestbuy\.com|newegg\.com)$/i;

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function deviceType(): "mobile" | "tablet" | "desktop" {
  const ua = navigator.userAgent;
  if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return "tablet";
  if (/Mobi|iPhone|Android/i.test(ua)) return "mobile";
  return "desktop";
}

/**
 * Counts clicks on links that leave the site, written to `outbound_clicks` in Supabase.
 *
 * One listener on the document covers every buy button on every page (console, VS,
 * Finder, Best of, guides) without touching them, and keeps working as pages are
 * redesigned. Buttons can name themselves with `data-placement="..."`.
 *
 * Uses fetch with keepalive so the request survives a same-tab navigation, and is
 * fire-and-forget: a failed insert can never block or break the click.
 */
export function OutboundClickTracker() {
  useEffect(() => {
    if (!PRODUCTION_HOSTS.has(window.location.hostname)) return;
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return;
    if (navigator.webdriver || /bot|crawl|spider|Headless/i.test(navigator.userAgent)) return;

    const onClick = (event: MouseEvent) => {
      // Left click and middle click (open in new tab) both count.
      if (event.button !== 0 && event.button !== 1) return;
      // The owner's own test clicks: any browser that has opened the admin is skipped.
      if (isOwnerBrowser()) return;
      // Admin pages are only ever the owner's (their "Find on Amazon" links logged as
      // buy clicks for no console before the owner-browser check existed).
      if (window.location.pathname.startsWith("/admin")) return;
      const target = event.target as Element | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.protocol !== "https:" && url.protocol !== "http:") return;
      const internal = url.hostname === window.location.hostname || PRODUCTION_HOSTS.has(url.hostname);
      // /go/amazon picks the visitor's own Amazon store, so it's a shop click too.
      const goAmazon = internal && url.pathname === "/go/amazon";
      if (internal && !goAmazon) return;

      const host = goAmazon ? "amazon" : url.hostname.replace(/^www\./, "");
      // Official pages and brand sites are never shop clicks, even on a shop's own domain
      // (Ayaneo sells from ayaneo.com, which is also KONKR's official page).
      const notShop = !!anchor.closest('[data-shop="no"]');
      const isShop = !notShop && (goAmazon || /\bsponsored\b/i.test(anchor.rel) || SHOP_HOSTS.test(host));
      const placement = anchor.closest("[data-placement]")?.getAttribute("data-placement") ?? null;
      // The device the button is for (data-product), so search links count per console too.
      const product = anchor.closest("[data-product]")?.getAttribute("data-product") ?? null;
      // Launch price shown with the button, when the button names one (data-price).
      const priceRaw = Number(anchor.closest("[data-price]")?.getAttribute("data-price"));
      const price = Number.isFinite(priceRaw) && priceRaw > 0 && priceRaw < 100000 ? priceRaw : null;

      try {
        void fetch(`${SUPABASE_URL}/rest/v1/outbound_clicks`, {
          method: "POST",
          keepalive: true,
          headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            "Content-Type": "application/json",
            Prefer: "return=minimal",
          },
          body: JSON.stringify({
            from_path: window.location.pathname.slice(0, 300),
            to_host: host.slice(0, 200),
            to_path: url.pathname.slice(0, 300),
            is_shop: isShop,
            placement: placement ? placement.slice(0, 50) : null,
            product: product ? product.slice(0, 120) : null,
            device: deviceType(),
            price_usd: price,
            // The last site tool used in this tab before the click (finder / search / vs).
            via: getVia(),
          }),
        }).catch(() => {});
      } catch {
        // Never let counting break the click.
      }
    };

    // auxclick catches middle-click; capture phase so stopPropagation elsewhere can't hide it.
    document.addEventListener("click", onClick, true);
    document.addEventListener("auxclick", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("auxclick", onClick, true);
    };
  }, []);

  return null;
}
