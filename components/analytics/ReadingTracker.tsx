"use client";

import { useEffect, useRef } from "react";
import { logEvent } from "@/lib/analytics/events";

/** Time with no scrolling, typing or moving counts as reading for at most this long. */
const IDLE_MS = 60_000;
const MAX_LEAVES = 6;

/** What a link is, for "what they did next". Null for a jump inside the same page. */
function kindOfLink(a: HTMLAnchorElement): "shop" | "console" | "article" | "page" | "away" | null {
  let url: URL;
  try {
    url = new URL(a.href, window.location.href);
  } catch {
    return null;
  }
  if (/\bsponsored\b/i.test(a.rel) || url.pathname === "/go/amazon") return "shop";
  if (url.origin !== window.location.origin) return "away";
  if (url.pathname === window.location.pathname) return null;
  if (/^\/consoles\/[^/]+\/?$/.test(url.pathname)) return "console";
  if (/^\/(news|best|awards)\/./.test(url.pathname)) return "article";
  return "page";
}

/**
 * How far people read an article or buying guide (owner, 2026-12-25), written to site_events as
 * `read` and shown in the admin under Insights, Articles. Put it where the reading ends: the
 * empty marker it leaves there is what "finished" is measured against.
 *
 * One `open` when the page opens, then a `leave` each time the tab is hidden or closed or they
 * go on to another page, with the furthest point (0 to 100), the seconds spent while the tab was
 * in view, and where they went. `v` is a random id for this one opening, kept nowhere, so the
 * leaves of one reading can be put together. The live site only, never the owner's own browser.
 */
export function ReadingTracker() {
  const end = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    // The address can already be the next page's when React removes this one.
    const path = window.location.pathname;
    const v = Math.random().toString(36).slice(2, 12);
    let depth = 0;
    let secs = 0;
    let last = Date.now();
    let next: string | undefined;
    let sent = 0;

    const tick = () => {
      const now = Date.now();
      if (document.visibilityState === "visible") secs += Math.min(now - last, IDLE_MS) / 1000;
      last = now;
    };
    // The layout scrolls an inner box, not the window.
    const box = end.current?.closest<HTMLElement>("[data-scroll-root]") ?? null;
    const measure = () => {
      const mark = end.current?.getBoundingClientRect().top;
      if (mark === undefined) return;
      const top = box ? box.getBoundingClientRect().top - box.scrollTop : -window.scrollY;
      const share = mark - top > 0 ? (window.innerHeight - top) / (mark - top) : 1;
      depth = Math.max(depth, Math.min(100, Math.round(share * 100)));
    };
    const leave = () => {
      if (sent >= MAX_LEAVES) return;
      sent++;
      logEvent("read", { step: "leave", v, depth, secs: Math.round(secs), next }, path);
      next = undefined;
    };

    let frame = 0;
    const onScroll = () => {
      tick();
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; measure(); });
    };
    const onVisible = () => {
      if (document.visibilityState === "hidden") {
        // Already hidden, so the last stretch is added by hand.
        secs += Math.min(Date.now() - last, IDLE_MS) / 1000;
        leave();
      }
      last = Date.now();
    };
    const onPageHide = () => { tick(); leave(); };
    const onClick = (e: MouseEvent) => {
      tick();
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      const kind = a && kindOfLink(a);
      if (kind) next = kind;
    };

    logEvent("read", { step: "open", v }, path);
    // Not yet: coming from another page, the box still sits where that page was scrolled to.
    frame = requestAnimationFrame(() => { frame = 0; measure(); });

    const quiet = { passive: true } as const;
    const scroller = box ?? window;
    scroller.addEventListener("scroll", onScroll, quiet);
    window.addEventListener("pointermove", tick, quiet);
    window.addEventListener("keydown", tick, quiet);
    document.addEventListener("click", onClick, true);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      tick();
      leave();
      cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", tick);
      window.removeEventListener("keydown", tick);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, []);

  return <span ref={end} aria-hidden="true" className="block h-0" />;
}
