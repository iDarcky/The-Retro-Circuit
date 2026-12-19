"use client";

import { useEffect } from "react";
import { trackAwards } from "../../lib/awards/track";

/**
 * Counts how far people get: one GoatCounter event the first time each milestone slide is
 * mostly on screen. Also opens a shared link (…/awards/2026#best-value) at its slide.
 */
export function AwardsTracker({ milestones }: { milestones: string[] }) {
  useEffect(() => {
    const target = decodeURIComponent(window.location.hash.slice(1));
    const slide = target ? document.getElementById(target) : null;
    if (slide?.classList.contains("awards-slide")) slide.scrollIntoView({ block: "start" });
  }, []);

  useEffect(() => {
    const els = milestones.flatMap((id) => {
      const el = document.getElementById(id);
      return el ? [el] : [];
    });
    if (!els.length || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          trackAwards(`reached-${e.target.id}`);
          io.unobserve(e.target);
        }
      },
      { threshold: 0.5 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [milestones]);

  return null;
}
