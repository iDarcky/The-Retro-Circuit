"use client";

import { useEffect } from "react";
import { awardsSource, logAwards, trackAwards } from "../../lib/awards/track";

/**
 * Counts how far people get on the awards page:
 * - GoatCounter: one event the first time each milestone slide is mostly on screen.
 * - site_events (`awards`, read by the admin Insights "Awards page" box): one `open` with where
 *   the visitor came from, one `slide` the first time each slide is half on screen (its place,
 *   1 to the number of slides), and a `leave` when the tab is hidden or closed or they go on to
 *   another page here, with the time spent and the furthest slide reached.
 * Also opens a shared link (…/awards/2026#best-value) at its slide.
 */
export function AwardsTracker({ milestones }: { milestones: string[] }) {
  useEffect(() => {
    const target = decodeURIComponent(window.location.hash.slice(1));
    const slide = target ? document.getElementById(target) : null;
    if (slide?.classList.contains("awards-slide")) slide.scrollIntoView({ block: "start" });
  }, []);

  useEffect(() => {
    const slides = Array.from(document.querySelectorAll<HTMLElement>("[data-awards-slide]"));
    const total = slides.length;
    const started = Date.now();
    let furthest = 0;
    let leaves = 0;
    const seen = new Set<string>();

    logAwards("open", { from: awardsSource(), hash: window.location.hash.slice(1, 40) || undefined, of: total });

    const leave = () => {
      if (leaves >= 5) return;
      leaves++;
      logAwards("leave", { secs: Math.round((Date.now() - started) / 1000), furthest, of: total });
    };
    const onHidden = () => {
      if (document.visibilityState === "hidden") leave();
    };
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", leave);

    if (!("IntersectionObserver" in window)) {
      return () => {
        leave();
        document.removeEventListener("visibilitychange", onHidden);
        window.removeEventListener("pagehide", leave);
      };
    }
    const keys = new Set(milestones);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          // Half the slide on screen, or half the screen for a slide taller than two screens.
          const need = Math.min(e.boundingClientRect.height, window.innerHeight) * 0.5;
          if (!e.isIntersecting || e.intersectionRect.height < need) continue;
          const el = e.target as HTMLElement;
          if (keys.has(el.id)) trackAwards(`reached-${el.id}`);
          if (seen.has(el.id)) continue;
          seen.add(el.id);
          const n = slides.indexOf(el) + 1;
          furthest = Math.max(furthest, n);
          logAwards("slide", { id: el.id, n, of: total });
          io.unobserve(el);
        }
      },
      { threshold: [0, 0.1, 0.25, 0.5, 0.75] },
    );
    slides.forEach((el) => io.observe(el));
    return () => {
      leave();
      io.disconnect();
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", leave);
    };
  }, [milestones]);

  return null;
}
