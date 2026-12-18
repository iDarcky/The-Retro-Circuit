"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

function root(): HTMLElement | null {
  return document.querySelector<HTMLElement>("[data-scroll-root]");
}

/**
 * Phones only (owner, 18 Dec): the intro and the end scroll freely, and snapping (one screen per
 * swipe) is on only through the awards, from the first chapter cover to the Golden D-Pad.
 * This sets `data-snap="on"` on the scroll root while the slide across the middle of the screen
 * is in that stretch; globals.css turns snapping on from it, on phones only. Desktop always snaps.
 * Also a back-to-top button once the opening is off screen. Through the awards it only shows
 * while you scroll back up, so it never sits on top of a winner's tile as you go forward.
 */
export function AwardsPhoneFlow({ from, to }: { from: string; to: string }) {
  const [away, setAway] = useState(false);

  useEffect(() => {
    const el = root();
    if (!el) return;
    let frame = 0;
    let last = el.scrollTop;
    let goingUp = false;
    const update = () => {
      frame = 0;
      const slides = Array.from(document.querySelectorAll<HTMLElement>("[data-awards-slide]"));
      const start = slides.findIndex((s) => s.id === from);
      const end = slides.findIndex((s) => s.id === to);
      const box = el.getBoundingClientRect();
      const mid = box.top + box.height / 2;
      const here = slides.findIndex((s) => {
        const r = s.getBoundingClientRect();
        return r.top <= mid && r.bottom > mid;
      });
      const inAwards = here >= start && here <= end && start >= 0;
      el.dataset.snap = inAwards ? "on" : "off";
      const y = el.scrollTop;
      if (Math.abs(y - last) > 4) {
        goingUp = y < last;
        last = y;
      }
      const opening = slides[0]?.getBoundingClientRect();
      const pastOpening = !!opening && opening.bottom < box.top + box.height / 3;
      setAway(pastOpening && (!inAwards || goingUp));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
      delete el.dataset.snap;
    };
  }, [from, to]);

  const toTop = () => {
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    root()?.scrollTo({ top: 0, behavior: smooth ? "smooth" : "auto" });
  };

  return (
    <button
      type="button"
      onClick={toTop}
      aria-label="Back to the top"
      tabIndex={away ? 0 : -1}
      aria-hidden={!away}
      className={`md:hidden fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 grid place-items-center w-11 h-11 bg-surface-card border border-line-strong text-fg motion-safe:transition-opacity duration-300 ${
        away ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
    >
      <ArrowUp className="w-5 h-5" aria-hidden />
    </button>
  );
}
