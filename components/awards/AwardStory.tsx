"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, Check, Crown, Share2, X } from "lucide-react";
import Link from "../ui/HoverPrefetchLink";
import type { Award, Entry } from "../../lib/awards/editions";
import type { HandheldFacts } from "../../lib/awards/facts";
import { AWARDS_REPAINT, REVEAL_SLIDE } from "./AwardsDPad";
import { Trophy } from "./Trophy";
import { OwnerNote } from "./Slide";
import ShopButtons from "../shop/ShopButtons";
import AffiliateDisclosure from "../console/swiss/AffiliateDisclosure";
import { trackAwards } from "../../lib/awards/track";
import { AwardVote } from "./AwardVote";

const key = (e: Entry) => `${e.brand ?? ""} ${e.name}`;
const byName = (a: Entry, b: Entry) => key(a).localeCompare(key(b));
/** No buy buttons under an award that makes fun of the winner. */
const NO_SHOPS = new Set(["flop-of-the-year"]);
const names = (list: Entry[]) => list.map((e) => `${e.brand ? `${e.brand} ` : ""}${e.name}`).join(" and ");

/**
 * Copies a link that opens the page at this slide. Phones get the system share sheet instead.
 * The shared title never names the winner, so the link doesn't spoil the reveal.
 */
export function ShareButton({
  id,
  title,
  label = "Share this award",
  tone = "outline",
  wide = false,
}: {
  id: string;
  title: string;
  label?: string;
  /** `dark` on the gold slide. */
  tone?: "outline" | "dark";
  /** Show the label as text, not just the icon. */
  wide?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}#${id}`;
    trackAwards(`share-${id}`);
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (e) {
        if ((e as Error)?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // No clipboard (an insecure page): nothing to do.
    }
  };
  const look =
    tone === "dark"
      ? "bg-surface-page text-fg hover:bg-surface-raised"
      : "border border-fg-muted hover:bg-fg hover:text-surface-page";
  const Icon = copied ? Check : Share2;
  return (
    <button
      type="button"
      onClick={share}
      aria-label={wide ? undefined : copied ? "Link copied" : label}
      title={copied ? "Link copied" : label}
      className={`shrink-0 inline-flex items-center justify-center gap-2 h-10 md:h-11 ${wide ? "px-4 md:px-5" : "w-10 md:w-11"} font-mono text-ds-label ${look}`}
    >
      <Icon className="w-4 h-4" aria-hidden />
      {wide && (copied ? "Link copied" : label)}
      <span className="sr-only" aria-live="polite">{copied ? "Link copied" : ""}</span>
    </button>
  );
}

/**
 * Reveal state for one slide. Nothing reveals on a timer (owner, 18 Dec). It opens on a press
 * (button, Enter, the d-pad's middle) or by scrolling: on every screen size the first scroll,
 * swipe, arrow down or d-pad down on an unrevealed award reveals it, and the next one moves on.
 * The slide says so with `data-unrevealed`, which AwardsDPad reads.
 */
export function useReveal(id: string) {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const slide = document.getElementById(id);
    if (slide) slide.dataset.unrevealed = revealed ? 'false' : 'true';
  }, [id, revealed]);

  useEffect(() => {
    const on = (ev: Event) => {
      if ((ev as CustomEvent<string>).detail === id) setRevealed(true);
    };
    window.addEventListener(REVEAL_SLIDE, on);
    return () => window.removeEventListener(REVEAL_SLIDE, on);
  }, [id]);
  return [revealed, setRevealed] as const;
}

/**
 * A handheld (or brand) as a tile: photo, then brand and name. On phones an award's nominees
 * stack as rows (photo left, name right) so they fill the screen; `compact` keeps the column
 * tile everywhere (the Golden D-Pad's row of four).
 */
export function Tile({
  entry,
  facts,
  state,
  compact = false,
  slim = false,
  onGold = false,
}: {
  entry: Entry;
  facts?: HandheldFacts;
  state: "idle" | "won" | "lost";
  compact?: boolean;
  /** Narrower photo in the phone row layout (the Golden D-Pad has four rows to fit). */
  slim?: boolean;
  /** The tile sits on the gold slide: the winner turns dark instead of gold. */
  onGold?: boolean;
}) {
  const won = state === "won";
  const image = entry.image ?? facts?.image;
  const winTone = onGold
    ? "relative z-10 bg-surface-page border-surface-page text-fg motion-safe:animate-[awards-pop_0.5s_ease-out_both]"
    : "relative z-10 bg-page border-page text-surface-page motion-safe:animate-[awards-pop_0.5s_ease-out_both]";
  const winInk = onGold ? "text-page" : "text-surface-page";
  const row = !compact; // rows on phones, columns from md up
  return (
    <div
      className={`-ml-px -mt-px flex ${row ? "flex-row md:flex-col" : "flex-col"} border transition-[opacity,background-color] duration-500 motion-reduce:transition-none ${
        won ? winTone : "bg-surface-card border-line text-fg"
      } ${state === "lost" ? (onGold ? "opacity-60" : "opacity-35") : ""}`}
    >
      <div
        className={`relative aspect-[4/3] grid place-items-center overflow-hidden ${row ? `${slim ? "w-[28%] max-md:max-w-[112px] max-md:[@media(max-height:620px)]:w-[22%]" : "w-[38%] max-md:max-w-[150px] max-md:[@media(max-height:620px)]:w-[29%]"} shrink-0 md:w-auto` : ""} ${won ? (onGold ? "bg-surface-page" : "bg-page") : "bg-surface-raised"}`}
      >
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt=""
            loading="lazy"
            className={`w-[78%] h-[78%] object-contain ${state === "lost" ? "grayscale" : ""}`}
          />
        ) : (
          <span
            className={`font-pixel text-[clamp(18px,3vw,34px)] ${won ? winInk : "text-line-strong"}`}
          >
            {entry.name.slice(0, 2)}
          </span>
        )}
        {won && (
          <span className={`${row ? "hidden md:flex" : "flex"} absolute top-0 left-0 right-0 items-center gap-2 h-7 md:h-8 px-2.5 md:px-3 font-mono text-[12px] md:text-ds-caption ${onGold ? "bg-page text-surface-page" : "bg-surface-page text-page"}`}>
            <Crown aria-hidden className="w-3.5 h-3.5 md:w-4 md:h-4" strokeWidth={2.5} />
            Winner
          </span>
        )}
      </div>
      <div className={`p-2 md:p-3.5 min-h-[54px] md:min-h-[72px] ${row ? "flex-1 flex flex-col justify-center px-4 md:block md:px-3.5" : ""}`}>
        {won && row && (
          <span className={`md:hidden mb-1.5 inline-flex items-center gap-1.5 font-mono text-[12px] ${onGold ? "text-page" : ""}`}>
            <Crown aria-hidden className="w-3.5 h-3.5" strokeWidth={2.5} />
            Winner
          </span>
        )}
        {entry.brand && (
          <span
            className={`block text-[12px] md:text-ds-caption font-mono ${won ? (onGold ? "text-fg-secondary" : "text-surface-page") : "text-fg-muted"}`}
          >
            {entry.brand}
          </span>
        )}
        <span
          className={`block leading-tight ${
            won
              ? `font-black ${row ? "text-ds-heading" : "text-[14px] md:text-ds-heading"}`
              : `font-semibold ${row ? "text-ds-body-lg" : "text-[13px] md:text-ds-body-lg"}`
          }`}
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
  label = "Why it won",
  placeholder = "Your words go here: two or three sentences on why it won.",
}: {
  award: Award;
  facts: Record<string, HandheldFacts>;
  onClose: () => void;
  /** The sheet's heading, e.g. "In the hall of fame". */
  label?: string;
  placeholder?: string;
}) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Rendered on <body>: inside the Golden D-Pad slide it inherited the gold slide's dark text and
  // was boxed in by the slide's entrance animation (an animated transform traps fixed elements).
  // It carries the page colour along, since that is set on the page's root.
  return createPortal(
    <div
      data-page="best"
      className="fixed inset-0 z-[60] flex items-end justify-center text-fg font-sans"
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-[rgba(10,10,12,0.8)] cursor-default"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${label}: ${award.name}`}
        className="relative w-full max-w-[760px] max-h-[calc(85svh/var(--zoom))] overflow-y-auto bg-surface-card border border-line-strong border-b-0 motion-safe:animate-[awards-sheet_0.35s_ease-out_both]"
      >
        <div className="sticky top-0 flex items-center justify-between h-12 px-5 bg-surface-card border-b border-line">
          <span className="flex items-center gap-2.5 font-mono text-ds-caption text-fg-secondary">
            <span aria-hidden className="w-2 h-2 bg-page" />
            {label}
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
                {f?.shops && !NO_SHOPS.has(award.id) && (
                  <ShopButtons
                    shops={f.shops}
                    placement="awards_sheet"
                    product={w.name}
                    price={f.price}
                    label="long"
                    className="mt-4 max-w-[440px]"
                  />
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
              <OwnerNote>{placeholder}</OwnerNote>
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
          {!NO_SHOPS.has(award.id) && award.winners.some((w) => w.slug && facts[w.slug]?.shops) && (
            <AffiliateDisclosure className="mt-6" />
          )}
        </div>
      </div>
    </div>,
    document.body,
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
  const openSheet = () => {
    trackAwards(`why-${id}`);
    setSheet(true);
  };
  const sealed = award.nominees.length === 0;
  const entries = sealed
    ? award.winners
    : [...award.winners, ...award.nominees].sort(byName);
  const winners = new Set(award.winners.map(key));
  const n = sealed && !revealed ? 1 : entries.length;
  // The tiles take the width the screen's height allows: each tile is a 4:3 photo plus about
  // 72px of name, under roughly 360px of bars, title and buttons. Capped at 400px a tile.
  const gridWidth = `min(100%, ${n * 400}px, calc(${n} * (100svh / var(--zoom) - 430px) * 4 / 3))`;

  return (
    <div className="flex-1 flex flex-col justify-center">
      <div className="w-full">
        <span
          aria-hidden
          className="block font-pixel leading-none text-[clamp(22px,2.6vw,40px)] text-line-strong select-none"
        >
          {String(index + 1).padStart(2, "0")}
        </span>
        <h3 className="m-0 mt-3 md:mt-4 font-sans font-black tracking-[-0.045em] leading-[0.92] text-[clamp(36px,min(5.4vw,8.5svh/var(--zoom)),84px)]">
          {award.name}
        </h3>
        {award.subtitle && (
          <p className="m-0 mt-2 md:mt-3 font-mono text-ds-label text-page">
            {award.subtitle}
          </p>
        )}
      </div>

      <div
        data-reveal-at
        className="mt-6 md:mt-8 w-full md:w-[var(--grid-w)]"
        style={{ "--grid-w": gridWidth } as CSSProperties}
      >
        <div className="flex items-center justify-between gap-3 mb-3">
          {revealed ? (
            <AwardVote id={id} />
          ) : (
            <p className="m-0 font-mono text-ds-caption text-fg-muted">
              {sealed ? "One pick" : `${entries.length} nominees`}
            </p>
          )}
          {!revealed ? (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="shrink-0 h-10 md:h-11 px-4 md:px-5 bg-violet-600 hover:bg-violet-500 text-white font-mono text-ds-label"
            >
              {award.winners.length > 1 ? "Reveal the winners" : "Reveal the winner"}
            </button>
          ) : (
            <span className="flex gap-2 motion-safe:animate-[awards-rise_0.4s_ease-out_both]">
              <button
                type="button"
                onClick={openSheet}
                className="shrink-0 h-10 md:h-11 px-4 md:px-5 border border-fg-muted font-mono text-ds-label hover:bg-fg hover:text-surface-page"
              >
                Why it won
              </button>
              <ShareButton id={id} title={`${award.name} · The Retro Circuit's Golden D-Pad Awards`} />
            </span>
          )}
        </div>
        {sealed && !revealed ? (
          <div className="aspect-[2/1] md:aspect-[4/3] grid place-items-center gap-3 border border-dashed border-line-strong bg-surface-card text-center p-6">
            <Trophy finish="gold" className="w-16 h-auto opacity-40" />
            <span className="font-mono text-ds-label text-fg-muted">
              Sealed until the reveal
            </span>
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 ${entries.length >= 3 ? "md:grid-cols-3" : entries.length === 2 ? "md:grid-cols-2" : ""} pl-px pt-px`}
          >
            {entries.map((e) => (
              <Tile
                key={key(e)}
                entry={e}
                facts={e.slug ? facts[e.slug] : undefined}
                state={!revealed ? "idle" : winners.has(key(e)) ? "won" : "lost"}
              />
            ))}
          </div>
        )}
      </div>
      <span className="sr-only">
        {chapter}, award {index + 1} of {total}
      </span>
      <p className="sr-only" aria-live="polite">
        {revealed ? `${award.winners.length > 1 ? "The winners" : "The winner"}: ${names(award.winners)}` : ""}
      </p>
      {sheet && (
        <WhySheet award={award} facts={facts} onClose={() => setSheet(false)} />
      )}
    </div>
  );
}

/**
 * The finale, laid out like the other awards (owner, 18 Dec): the title on top, the nominees below.
 * Before the reveal it reads "And the Golden D-Pad goes to..."; on reveal the whole slide turns
 * gold, the title becomes the winner, the winner's tile turns dark and pixel confetti falls.
 */
export function GoldenStory({
  id,
  award,
  facts,
}: {
  id: string;
  award: Award;
  facts: Record<string, HandheldFacts>;
}) {
  const [revealed, setRevealed] = useReveal(id);
  const [sheet, setSheet] = useState(false);
  const winner = award.winners[0];
  const all = [...award.winners, ...award.nominees].sort(byName);
  const winners = new Set(award.winners.map(key));
  const n = all.length;
  const openSheet = () => {
    trackAwards(`why-${id}`);
    setSheet(true);
  };
  const gridWidth = `min(100%, ${n * 330}px, calc(${n} * (100svh / var(--zoom) - 430px) * 4 / 3))`;

  useEffect(() => {
    document.getElementById(id)?.classList.toggle("awards-gold", revealed);
    if (revealed) trackAwards(`revealed-${id}`);
    // The fixed story bar switches to dark ink on the gold slide.
    window.dispatchEvent(new Event(AWARDS_REPAINT));
  }, [id, revealed]);

  return (
    <>
      {revealed && <PixelConfetti />}
      <div className="relative flex-1 flex flex-col justify-center">
        <div className="w-full">
          <p className={`m-0 flex items-center gap-3 font-mono text-ds-label ${revealed ? "" : "text-fg-secondary"}`}>
            <Trophy finish="gold" className="w-6 h-auto" />
            {revealed ? `${award.name} · ${award.subtitle}` : award.subtitle}
          </p>
          <h3
            key={revealed ? "winner" : "award"}
            className={`m-0 mt-3 md:mt-4 font-sans font-black tracking-[-0.045em] leading-[0.92] text-[clamp(36px,min(5.4vw,8.5svh/var(--zoom)),84px)] ${
              revealed ? "motion-safe:animate-[awards-rise_0.6s_ease-out_both]" : "text-page"
            }`}
          >
            {revealed ? (
              <>
                <span className="block font-bold text-[0.42em] tracking-[-0.02em] mb-1">{winner.brand}</span>
                {winner.name}
              </>
            ) : (
              award.name
            )}
          </h3>
        </div>

        <div
          data-reveal-at
          className="mt-6 md:mt-8 w-full md:w-[var(--grid-w)]"
          style={{ "--grid-w": gridWidth } as CSSProperties}
        >
          <div className="flex items-center justify-between gap-3 mb-3">
            {revealed ? (
              <AwardVote id={id} tone="gold" />
            ) : (
              <p className="m-0 text-[clamp(16px,1.6vw,22px)] font-bold tracking-[-0.01em]">
                And the Golden D-Pad goes to...
              </p>
            )}
            {!revealed ? (
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="shrink-0 h-10 md:h-11 px-4 md:px-5 bg-violet-600 hover:bg-violet-500 text-white font-mono text-ds-label"
              >
                Open the envelope
              </button>
            ) : (
              <span className="flex gap-2 motion-safe:animate-[awards-rise_0.4s_ease-out_both]">
                <button
                  type="button"
                  onClick={openSheet}
                  className="shrink-0 h-10 md:h-11 px-4 md:px-5 bg-surface-page text-fg font-mono text-ds-label hover:bg-surface-raised"
                >
                  Why it won
                </button>
                <ShareButton id={id} tone="dark" title={`${award.name} · The Retro Circuit's Golden D-Pad Awards`} />
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 pl-px pt-px">
            {all.map((e) => (
              <Tile
                key={key(e)}
                entry={e}
                facts={e.slug ? facts[e.slug] : undefined}
                state={!revealed ? "idle" : winners.has(key(e)) ? "won" : "lost"}
                onGold={revealed}
                slim
              />
            ))}
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {revealed ? `The Golden D-Pad goes to the ${names(award.winners)}` : ""}
      </p>
      {sheet && (
        <WhySheet
          award={award}
          facts={facts}
          onClose={() => setSheet(false)}
          placeholder="Your words go here: why it's the handheld of the year. Worth saying why it beats the Pocket Nova overall, since the Nova won best display and best retro performance."
        />
      )}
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
