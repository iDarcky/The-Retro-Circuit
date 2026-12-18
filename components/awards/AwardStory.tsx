"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight, Crown, X } from "lucide-react";
import Link from "../ui/HoverPrefetchLink";
import type { Award, Entry } from "../../lib/awards/editions";
import type { HandheldFacts } from "../../lib/awards/facts";
import { REVEAL_SLIDE } from "./AwardsDPad";
import { Trophy } from "./Trophy";
import { OwnerNote } from "./Slide";

const key = (e: Entry) => `${e.brand ?? ""} ${e.name}`;
const byName = (a: Entry, b: Entry) => key(a).localeCompare(key(b));

/** Listens for the d-pad's middle button on this slide. */
/**
 * Reveal state for one slide. It opens on a press (button, Enter, the d-pad's middle) or by itself:
 * - desktop: once the slide has settled on screen for `delay` ms (snapping moves one slide at a time);
 * - phone (no snapping, no d-pad): as you scroll, when the slide's `[data-reveal-at]` part
 *   (the nominee tiles, or the envelope line) reaches the middle of the screen.
 * Either way people who only scroll still see every winner (owner, 18 Dec).
 */
export function useReveal(id: string, delay = 700) {
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const on = (ev: Event) => {
      if ((ev as CustomEvent<string>).detail === id) setRevealed(true);
    };
    window.addEventListener(REVEAL_SLIDE, on);

    const slide = document.getElementById(id);
    const phone = window.matchMedia('(max-width: 767px)').matches;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let io: IntersectionObserver | undefined;
    if (slide && phone) {
      const target = slide.querySelector<HTMLElement>('[data-reveal-at]') ?? slide;
      io = new IntersectionObserver(([entry]) => entry.isIntersecting && setRevealed(true), {
        rootMargin: '0px 0px -45% 0px',
      });
      io.observe(target);
    } else if (slide) {
      io = new IntersectionObserver(
        ([entry]) => {
          clearTimeout(timer);
          if (entry.isIntersecting) timer = setTimeout(() => setRevealed(true), delay);
        },
        { threshold: 0.6 },
      );
      io.observe(slide);
    }

    return () => {
      window.removeEventListener(REVEAL_SLIDE, on);
      clearTimeout(timer);
      io?.disconnect();
    };
  }, [id, delay]);
  return [revealed, setRevealed] as const;
}

/** Instagram-style bars: one per award in the chapter, this one lit. */
export function StoryBars({ index, total }: { index: number; total: number }) {
  return (
    <div aria-hidden className="flex gap-1">
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`h-[3px] flex-1 ${i < index ? "bg-fg-secondary" : i === index ? "bg-page" : "bg-line-strong"}`}
        />
      ))}
    </div>
  );
}

/** A handheld (or brand) as a square tile: photo on top, name below. */
export function Tile({
  entry,
  facts,
  state,
}: {
  entry: Entry;
  facts?: HandheldFacts;
  state: "idle" | "won" | "lost";
}) {
  const won = state === "won";
  return (
    <div
      className={`-ml-px -mt-px flex flex-col border transition-[opacity,background-color] duration-500 motion-reduce:transition-none ${
        won
          ? "relative z-10 bg-page border-page text-surface-page motion-safe:animate-[awards-pop_0.5s_ease-out_both]"
          : "bg-surface-card border-line text-fg"
      } ${state === "lost" ? "opacity-35" : ""}`}
    >
      <div
        className={`relative aspect-square grid place-items-center overflow-hidden ${won ? "bg-page" : "bg-surface-raised"}`}
      >
        {facts?.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={facts.image}
            alt=""
            loading="lazy"
            className={`w-[78%] h-[78%] object-contain ${state === "lost" ? "grayscale" : ""}`}
          />
        ) : (
          <span
            className={`font-pixel text-[clamp(18px,3vw,34px)] ${won ? "text-surface-page" : "text-line-strong"}`}
          >
            {entry.name.slice(0, 2)}
          </span>
        )}
        {won && (
          <span className="absolute top-0 left-0 right-0 flex items-center gap-2 h-7 md:h-8 px-2.5 md:px-3 bg-surface-page text-page font-mono text-[12px] md:text-ds-caption">
            <Crown
              aria-hidden
              className="w-3.5 h-3.5 md:w-4 md:h-4"
              strokeWidth={2.5}
            />
            Winner
          </span>
        )}
      </div>
      <div className="p-2 md:p-3.5 min-h-[54px] md:min-h-[72px]">
        {entry.brand && (
          <span
            className={`block text-[12px] md:text-ds-caption font-mono ${won ? "text-surface-page" : "text-fg-muted"}`}
          >
            {entry.brand}
          </span>
        )}
        <span
          className={`block leading-tight ${won ? "font-black text-[14px] md:text-ds-heading" : "font-semibold text-[13px] md:text-ds-body-lg"}`}
        >
          {entry.name}
        </span>
        {won && <span className="sr-only">(winner)</span>}
      </div>
    </div>
  );
}

/** The bottom sheet: why it won (owner's words), the facts, a link to the page. */
export function WhySheet({
  award,
  facts,
  onClose,
}: {
  award: Award;
  facts: Record<string, HandheldFacts>;
  onClose: () => void;
}) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center">
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-surface-page/80 cursor-default"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Why it won: ${award.name}`}
        className="relative w-full max-w-[760px] max-h-[85svh] overflow-y-auto bg-surface-card border border-line-strong border-b-0 motion-safe:animate-[awards-sheet_0.35s_ease-out_both]"
      >
        <div className="sticky top-0 flex items-center justify-between h-12 px-5 bg-surface-card border-b border-line">
          <span className="flex items-center gap-2.5 font-mono text-ds-caption text-fg-secondary">
            <span aria-hidden className="w-2 h-2 bg-page" />
            Why it won
          </span>
          <button
            ref={close}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid place-items-center w-9 h-9 border border-line-strong hover:bg-fg hover:text-surface-page"
          >
            <X className="w-4 h-4" aria-hidden />
          </button>
        </div>
        <div className="p-5 md:p-8">
          <p className="m-0 font-pixel text-[13px] leading-relaxed text-page">
            {award.name}
          </p>
          {award.winners.map((w) => {
            const f = w.slug ? facts[w.slug] : undefined;
            const rows = f
              ? ([
                  [
                    "Launch price",
                    f.price != null
                      ? `$${f.price.toLocaleString("en-US")}`
                      : null,
                  ],
                  ["Chip", f.chip],
                  ["Screen", f.screen != null ? `${f.screen} in` : null],
                  ["Weight", f.weight != null ? `${f.weight} g` : null],
                  [
                    "Released",
                    f.released
                      ? new Date(f.released).toLocaleDateString("en-GB", {
                          month: "long",
                          year: "numeric",
                        })
                      : null,
                  ],
                ].filter((r) => r[1]) as [string, string][])
              : [];
            return (
              <div key={key(w)} className="mt-3">
                <p className="m-0 text-[clamp(28px,4vw,44px)] font-black tracking-[-0.03em] leading-none">
                  {w.brand && (
                    <span className="text-fg-secondary font-bold">
                      {w.brand}{" "}
                    </span>
                  )}
                  {w.name}
                </p>
                {w.note && (
                  <p className="m-0 mt-2 font-mono text-ds-label text-fg-muted">
                    {w.note}
                  </p>
                )}
                {rows.length > 0 && (
                  <dl className="m-0 mt-6 grid grid-cols-2 sm:grid-cols-3 pl-px pt-px">
                    {rows.map(([k, v]) => (
                      <div
                        key={k}
                        className="-ml-px -mt-px border border-line p-3"
                      >
                        <dt className="font-mono text-ds-caption text-fg-muted">
                          {k}
                        </dt>
                        <dd className="m-0 mt-1 text-ds-body">{v}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            );
          })}
          <div className="mt-7">
            {award.why?.length ? (
              award.why.map((p, i) => (
                <p
                  key={i}
                  className="m-0 mb-4 text-ds-body-lg text-fg-secondary"
                >
                  {p}
                </p>
              ))
            ) : (
              <OwnerNote>
                Your words go here: two or three sentences on why it won.
              </OwnerNote>
            )}
          </div>
          {award.winners[0]?.slug && (
            <Link
              href={`/consoles/${award.winners[0].slug}`}
              className="inline-flex items-center gap-2 mt-6 h-10 px-4 border border-fg-muted font-mono text-ds-label hover:bg-fg hover:text-surface-page"
            >
              Full specs <ArrowUpRight className="w-4 h-4" aria-hidden />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * One award as a full-screen story: bars on top, the award's name big on the left, the
 * nominees as photo tiles on the right. Reveal turns the winner's tile gold and dims the rest;
 * "Why it won" then opens the sheet.
 */
export function AwardStory({
  id,
  award,
  index,
  total,
  chapter,
  facts,
}: {
  id: string;
  award: Award;
  index: number;
  total: number;
  chapter: string;
  facts: Record<string, HandheldFacts>;
}) {
  const [revealed, setRevealed] = useReveal(id);
  const [sheet, setSheet] = useState(false);
  const sealed = award.nominees.length === 0;
  const entries = sealed
    ? award.winners
    : [...award.winners, ...award.nominees].sort(byName);
  const winners = new Set(award.winners.map(key));
  const cols =
    entries.length >= 3
      ? "grid-cols-3"
      : entries.length === 2
        ? "grid-cols-2"
        : "grid-cols-1";

  return (
    <div className="md:col-span-12 flex flex-col h-full">
      <StoryBars index={index} total={total} />
      <p className="m-0 mt-4 font-mono text-ds-caption text-fg-muted">
        {chapter} · {String(index + 1).padStart(2, "0")} /{" "}
        {String(total).padStart(2, "0")}
      </p>
      <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10 items-center mt-4 md:mt-0">
        <div className="md:col-span-5 relative">
          <span
            aria-hidden
            className="block mb-4 md:mb-6 font-pixel leading-none text-[clamp(56px,8vw,120px)] text-line-strong select-none"
          >
            {String(index + 1).padStart(2, "0")}
          </span>
          <h3 className="relative m-0 font-sans font-black tracking-[-0.045em] leading-[0.92] text-[clamp(38px,5.6vw,88px)]">
            {award.name}
          </h3>
          {award.subtitle && (
            <p className="relative m-0 mt-3 font-mono text-ds-label text-page">
              {award.subtitle}
            </p>
          )}
          <div className="relative mt-6 md:mt-8 flex flex-wrap gap-3">
            {!revealed ? (
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="h-11 px-5 bg-violet-600 hover:bg-violet-500 text-white font-mono text-ds-label"
              >
                {award.winners.length > 1
                  ? "Reveal the winners"
                  : "Reveal the winner"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSheet(true)}
                className="h-11 px-5 border border-fg-muted font-mono text-ds-label hover:bg-fg hover:text-surface-page motion-safe:animate-[awards-rise_0.4s_ease-out_both]"
              >
                Why it won
              </button>
            )}
          </div>
        </div>
        <div
          data-reveal-at
          className={`md:col-span-7 ${sealed ? "max-w-[300px] md:max-w-[360px] w-full md:justify-self-end" : ""}`}
        >
          <p className="m-0 mb-3 font-mono text-ds-caption text-fg-muted">
            {!revealed
              ? sealed
                ? "One pick"
                : `${entries.length} nominees`
              : award.winners.length > 1
                ? "The winners"
                : "The winner"}
          </p>
          {sealed && !revealed ? (
            <div className="aspect-square grid place-items-center gap-3 border border-dashed border-line-strong bg-surface-card text-center p-6">
              <Trophy finish="gold" className="w-16 h-auto opacity-40" />
              <span className="font-mono text-ds-label text-fg-muted">
                Sealed until the reveal
              </span>
            </div>
          ) : (
            <div
              className={`grid ${entries.length === 2 && sealed ? "grid-cols-2" : cols} pl-px pt-px`}
            >
              {entries.map((e) => (
                <Tile
                  key={key(e)}
                  entry={e}
                  facts={e.slug ? facts[e.slug] : undefined}
                  state={
                    !revealed ? "idle" : winners.has(key(e)) ? "won" : "lost"
                  }
                />
              ))}
            </div>
          )}
        </div>
      </div>
      {sheet && (
        <WhySheet award={award} facts={facts} onClose={() => setSheet(false)} />
      )}
    </div>
  );
}

/** The finale. The nominees, a drumroll line, then the whole slide turns gold. */
export function GoldenStory({
  id,
  award,
  facts,
}: {
  id: string;
  award: Award;
  facts: Record<string, HandheldFacts>;
}) {
  const [revealed, setRevealed] = useReveal(id, 2500);
  const [sheet, setSheet] = useState(false);
  const winner = award.winners[0];
  const all = [...award.winners, ...award.nominees].sort(byName);
  const f = winner.slug ? facts[winner.slug] : undefined;

  useEffect(() => {
    const el = document.getElementById(id);
    el?.classList.toggle("awards-gold", revealed);
  }, [id, revealed]);

  if (!revealed) {
    return (
      <div className="md:col-span-12 grid justify-items-center text-center">
        <Trophy
          finish="gold"
          className="w-12 md:w-24 h-auto opacity-60"
          title="The Golden D-Pad trophy"
        />
        <p className="m-0 mt-6 font-mono text-ds-label text-fg-secondary">
          {award.subtitle}
        </p>
        <h2 className="m-0 mt-2 font-sans font-black tracking-[-0.045em] leading-[0.92] text-[clamp(40px,6vw,96px)] text-page">
          {award.name}
        </h2>
        <p className="m-0 mt-6 md:mt-8 text-ds-body-lg text-fg-secondary">
          The nominees are
        </p>
        <div className="mt-4 grid grid-cols-4 pl-px pt-px w-full max-w-[880px]">
          {all.map((e) => (
            <Tile
              key={key(e)}
              entry={e}
              facts={e.slug ? facts[e.slug] : undefined}
              state="idle"
            />
          ))}
        </div>
        <p data-reveal-at className="m-0 mt-8 text-[clamp(22px,3vw,36px)] font-bold tracking-[-0.02em]">
          And the Golden D-Pad goes to...
        </p>
        <button
          type="button"
          onClick={() => setRevealed(true)}
          className="mt-5 h-12 px-6 bg-violet-600 hover:bg-violet-500 text-white font-mono text-ds-label"
        >
          Open the envelope
        </button>
      </div>
    );
  }

  return (
    <>
      <PixelConfetti />
      <div className="md:col-span-12 grid grid-cols-1 md:grid-cols-12 gap-8 items-center text-surface-page motion-safe:animate-[awards-rise_0.7s_ease-out_both]">
        <div className="md:col-span-7">
          <p className="m-0 font-mono text-ds-label">
            {award.name} · {award.subtitle}
          </p>
          <p className="m-0 mt-4 text-[clamp(20px,2.4vw,30px)] font-bold">
            {winner.brand}
          </p>
          <p className="m-0 font-sans font-black tracking-[-0.055em] leading-[0.86] text-[clamp(64px,11vw,180px)]">
            {winner.name}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setSheet(true)}
              className="h-11 px-5 bg-surface-page text-fg font-mono text-ds-label hover:bg-surface-raised"
            >
              Why it won
            </button>
          </div>
        </div>
        <div className="md:col-span-5 grid place-items-center">
          {f?.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={f.image}
              alt={`${winner.brand} ${winner.name}`}
              className="w-full max-w-[420px] aspect-square object-contain"
            />
          ) : (
            <Trophy finish="gold" className="w-48 h-auto" />
          )}
        </div>
        {sheet && (
          <WhySheet
            award={award}
            facts={facts}
            onClose={() => setSheet(false)}
          />
        )}
      </div>
    </>
  );
}

/** The logo's four face-button colours plus ink, raining once over the gold slide. Motion-safe only. */
const CONFETTI = ["#8b5cf6", "#22d3ee", "#ef4444", "#fb923c", "#0a0a0c"];

function PixelConfetti() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden"
    >
      {Array.from({ length: 56 }, (_, i) => {
        const left = (i * 37) % 100;
        const size = 6 + ((i * 5) % 4) * 3;
        const delay = ((i * 13) % 20) / 20;
        const duration = 1.8 + ((i * 7) % 10) / 8;
        return (
          <span
            key={i}
            className="absolute top-0 animate-[awards-fall_var(--d)_ease-in_var(--delay)_both]"
            style={
              {
                left: `${left}%`,
                width: size,
                height: size,
                background: CONFETTI[i % CONFETTI.length],
                "--d": `${duration}s`,
                "--delay": `${delay}s`,
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
