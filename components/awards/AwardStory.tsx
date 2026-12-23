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
  className = "",
}: {
  entry: Entry;
  facts?: HandheldFacts;
  state: "idle" | "won" | "lost";
  compact?: boolean;
  /** Narrower photo in the phone row layout (the Golden D-Pad has four rows to fit). */
  slim?: boolean;
  /** The tile sits on the gold slide: the winner turns dark instead of gold. */
  onGold?: boolean;
  className?: string;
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
      className={`${className} -ml-px -mt-px flex ${row ? "flex-row md:flex-col" : "flex-col"} border transition-[opacity,background-color] duration-500 motion-reduce:transition-none ${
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

/** The handful of facts shown for a winner: on the slide after the reveal and in the details sheet. */
function factRows(f: HandheldFacts | undefined, withWeight = true): [string, string][] {
  if (!f) return [];
  const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
  return (
    [
      // A range when the configurations differ, so "Most expensive way to play Tetris" doesn't show
      // only the Next 2's $2,999 starting price.
      ["Launch price", f.price != null ? (f.priceTop != null ? `${usd(f.price)} to ${usd(f.priceTop)}` : usd(f.price)) : null],
      ["Chip", f.chip],
      ["Screen", f.screen != null ? `${f.screen} in` : null],
      ["Weight", withWeight && f.weight != null ? `${f.weight} g` : null],
      [
        "Released",
        f.released ? new Date(f.released).toLocaleDateString("en-GB", { month: "long", year: "numeric" }) : null,
      ],
    ] as [string, string | null | undefined][]
  ).filter((r): r is [string, string] => !!r[1]);
}

/**
 * The owner's "why it won" words. Without them, previews show where the words go and the live
 * site shows nothing, so an unwritten award never shows a placeholder to visitors.
 */
function WhyWords({ award, preview, placeholder, className = "" }: { award: Award; preview: boolean; placeholder: string; className?: string }) {
  if (award.why?.length) {
    return (
      <div className={className}>
        {award.why.map((p, i) => (
          <p key={i} className="m-0 mb-3 last:mb-0">
            {p}
          </p>
        ))}
      </div>
    );
  }
  return preview ? <OwnerNote>{placeholder}</OwnerNote> : null;
}

const WHY_PLACEHOLDER = "Your words go here: two or three sentences on why it won.";

/**
 * What shows beside the winner once it has moved to the middle: its facts on one side, why it
 * won on the other. `side` lays the pair out left and right from md up, above and below on phones.
 */
function FactsBlock({ rows, gold, note }: { rows: [string, string][]; gold: boolean; note?: string }) {
  if (!rows.length && !note) return null;
  return (
    <div className="w-full">
      <p className={`m-0 mb-1.5 md:mb-3 font-mono text-[12px] md:text-ds-caption ${gold ? "text-surface-page/70" : "text-page"}`}>The facts</p>
      {note && <p className={`m-0 font-semibold text-ds-body ${gold ? "text-surface-page" : "text-fg"}`}>{note}</p>}
      <dl className="m-0 grid grid-cols-2 md:grid-cols-1 gap-x-4 gap-y-1 md:gap-y-2.5">
        {rows.map(([k, v], i) => (
          <div key={k} className={`min-w-0 ${i >= 2 ? "max-md:[@media(max-height:620px)]:hidden" : ""}`}>
            <dt className={`font-mono text-[11px] md:text-ds-caption ${gold ? "text-surface-page/60" : "text-fg-muted"}`}>{k}</dt>
            <dd className={`m-0 truncate text-[13px] md:text-ds-body ${gold ? "text-surface-page" : "text-fg"}`}>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function WhyBlock({ award, preview, gold, placeholder }: { award: Award; preview: boolean; gold: boolean; placeholder: string }) {
  if (!award.why?.length && !preview) return null;
  return (
    <div className="w-full">
      <p className={`m-0 mb-1.5 md:mb-3 font-mono text-[12px] md:text-ds-caption ${gold ? "text-surface-page/70" : "text-page"}`}>Why it won</p>
      <WhyWords
        award={award}
        preview={preview}
        placeholder={placeholder}
        className={`text-[14px] leading-snug md:text-ds-body md:leading-relaxed line-clamp-4 max-md:[@media(max-height:620px)]:line-clamp-3 md:line-clamp-[9] ${gold ? "text-surface-page" : "text-fg-secondary"}`}
      />
    </div>
  );
}

/**
 * The nominees, and the reveal (owner, 19 Dec): the other nominees fade away, the winner glides
 * to the middle, then its facts appear on one side and why it won on the other. Every tile keeps
 * its place in the grid, so nothing on the slide jumps; the winner only moves by a transform,
 * measured from the tiles' layout slots (offsetLeft/Top ignore transforms) and re-measured on
 * resize. With reduced motion it all simply appears.
 */
function RevealStage({
  award,
  entries,
  revealed,
  facts,
  preview,
  gold = false,
  slim = false,
  cols,
  placeholder = WHY_PLACEHOLDER,
}: {
  award: Award;
  entries: Entry[];
  revealed: boolean;
  facts: Record<string, HandheldFacts>;
  preview: boolean;
  gold?: boolean;
  slim?: boolean;
  /** Grid columns from md up, e.g. "md:grid-cols-3". */
  cols: string;
  placeholder?: string;
}) {
  const grid = useRef<HTMLDivElement>(null);
  const winnerKeys = new Set(award.winners.map(key));
  const n = entries.length;
  const winIdx = entries.findIndex((e) => winnerKeys.has(key(e)));
  // One winner among nominees: the spotlight. Anything else just marks the winners.
  const stage = award.winners.length === 1 && winIdx >= 0 && n > 1;
  const winner = award.winners[0];
  const f = winner?.slug ? facts[winner.slug] : undefined;

  useEffect(() => {
    const el = grid.current;
    if (!el || !stage) return;
    if (!revealed) {
      for (const v of ["--wx", "--wy", "--fl", "--fr", "--ft", "--fb"]) el.style.removeProperty(v);
      return;
    }
    const place = () => {
      const slots = Array.from(el.querySelectorAll<HTMLElement>(":scope > [data-slot]"));
      const w = slots[winIdx];
      if (!w) return;
      // A row of tiles (md up) centres the winner across; a column (phones) centres it down.
      const across = slots.some((x) => x.offsetLeft !== slots[0].offsetLeft);
      const left = across ? (el.clientWidth - w.offsetWidth) / 2 : w.offsetLeft;
      const top = across ? w.offsetTop : (el.clientHeight - w.offsetHeight) / 2;
      el.style.setProperty("--wx", `${left - w.offsetLeft}px`);
      el.style.setProperty("--wy", `${top - w.offsetTop}px`);
      // The space left on each side of the winner, for its facts and its words. The winner's
      // tile can be taller than the others (its name is bigger), so this is measured, not shared out.
      el.style.setProperty("--fl", `${left}px`);
      el.style.setProperty("--fr", `${el.clientWidth - left - w.offsetWidth}px`);
      el.style.setProperty("--ft", `${top}px`);
      el.style.setProperty("--fb", `${el.clientHeight - top - w.offsetHeight}px`);
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [revealed, stage, winIdx]);

  const flank = "absolute flex flex-col justify-center overflow-hidden max-md:inset-x-0 md:inset-y-0 motion-safe:animate-[awards-rise_0.5s_ease-out_0.75s_both]";
  return (
    <div
      ref={grid}
      className={`relative grid grid-cols-1 ${cols} pl-px pt-px`}
    >
      {entries.map((e, i) => {
        const won = winnerKeys.has(key(e));
        const gone = revealed && stage && !won;
        return (
          <div
            key={key(e)}
            data-slot
            aria-hidden={gone || undefined}
            className={`flex min-w-0 ${
              stage
                ? won
                  ? "relative z-10 transition-transform duration-700 delay-150 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none"
                  : "transition-opacity duration-500 motion-reduce:transition-none"
                : ""
            } ${gone ? "opacity-0 pointer-events-none" : ""}`}
            style={stage && i === winIdx ? { transform: "translate(var(--wx, 0px), var(--wy, 0px))" } : undefined}
          >
            <Tile
              entry={e}
              facts={e.slug ? facts[e.slug] : undefined}
              state={!revealed ? "idle" : won ? "won" : "lost"}
              onGold={gold && revealed}
              slim={slim}
              className="flex-1 min-w-0"
            />
          </div>
        );
      })}
      {revealed && stage && (
        <>
          <div className={`${flank} max-md:justify-end max-md:top-0 max-md:h-[var(--ft,33%)] max-md:pb-2 md:left-0 md:w-[var(--fl,33%)] md:pr-6 md:items-end md:text-right`}>
            <FactsBlock rows={factRows(f, false).slice(0, 4)} gold={gold} note={winner.note} />
          </div>
          <div className={`${flank} max-md:justify-start max-md:bottom-0 max-md:h-[var(--fb,33%)] max-md:pt-2 md:right-0 md:w-[var(--fr,33%)] md:pl-6`}>
            <WhyBlock award={award} preview={preview} gold={gold} placeholder={placeholder} />
          </div>
        </>
      )}
    </div>
  );
}

/** The bottom sheet: why it won (owner's words), the facts, a link to the page. */
export function WhySheet({
  award,
  facts,
  onClose,
  label = "Why it won",
  placeholder = WHY_PLACEHOLDER,
  preview = false,
}: {
  award: Award;
  facts: Record<string, HandheldFacts>;
  onClose: () => void;
  /** Preview deployments show where unwritten words go; the live site leaves them out. */
  preview?: boolean;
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
            const rows = factRows(f);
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
            <WhyWords award={award} preview={preview} placeholder={placeholder} className="text-ds-body-lg text-fg-secondary" />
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
 * One award as a full-screen story: the award's name big on top, the nominees as photo tiles
 * below. Reveal (owner, 19 Dec): the other nominees fade, the winner glides to the middle, and
 * its facts and why it won appear beside it. A one-pick award opens its seal the same way, with
 * the words beside the winner. "Details" opens the sheet with the shops and the full specs link.
 */
export function AwardStory({
  id,
  award,
  index,
  total,
  chapter,
  facts,
  preview = false,
}: {
  id: string;
  award: Award;
  index: number;
  total: number;
  chapter: string;
  facts: Record<string, HandheldFacts>;
  /** A preview deployment: unwritten words show where they go. */
  preview?: boolean;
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
  const single = award.winners[0];
  const singleFacts = award.winners.length === 1 && single?.slug ? facts[single.slug] : undefined;
  // A sealed award, once open, sets its winner(s) beside a column of words.
  const n = sealed ? (revealed ? entries.length + 1 : 1) : entries.length;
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
                Details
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
        ) : sealed ? (
          <div className={`grid grid-cols-1 ${entries.length > 1 ? "md:grid-cols-3" : "md:grid-cols-2"} pl-px pt-px`}>
            {entries.map((e) => (
              <Tile key={key(e)} entry={e} facts={e.slug ? facts[e.slug] : undefined} state="won" />
            ))}
            <div className="min-w-0 flex flex-col justify-center gap-4 md:gap-6 pt-4 md:pt-0 md:pl-6 motion-safe:animate-[awards-rise_0.5s_ease-out_0.35s_both]">
              <WhyBlock award={award} preview={preview} gold={false} placeholder={WHY_PLACEHOLDER} />
              {singleFacts && <FactsBlock rows={factRows(singleFacts, false).slice(0, 4)} gold={false} />}
            </div>
          </div>
        ) : (
          <RevealStage
            award={award}
            entries={entries}
            revealed={revealed}
            facts={facts}
            preview={preview}
            cols={entries.length >= 3 ? "md:grid-cols-3" : entries.length === 2 ? "md:grid-cols-2" : ""}
          />
        )}
      </div>
      <span className="sr-only">
        {chapter}, award {index + 1} of {total}
      </span>
      <p className="sr-only" aria-live="polite">
        {revealed ? `${award.winners.length > 1 ? "The winners" : "The winner"}: ${names(award.winners)}` : ""}
      </p>
      {sheet && (
        <WhySheet award={award} facts={facts} preview={preview} onClose={() => setSheet(false)} />
      )}
    </div>
  );
}

const GOLDEN_PLACEHOLDER =
  "Your words go here: why it's the handheld of the year. Worth saying why it beats the Pocket Nova overall, since the Nova won best display and best retro performance.";

/**
 * The finale, laid out like the other awards (owner, 18 Dec): the title on top, the nominees below.
 * Before the reveal it reads "And the Golden D-Pad goes to..."; on reveal the whole slide turns
 * gold, the title becomes the winner, pixel confetti falls, and the winner glides to the middle
 * with its facts and why it won beside it.
 */
export function GoldenStory({
  id,
  award,
  facts,
  preview = false,
}: {
  id: string;
  award: Award;
  facts: Record<string, HandheldFacts>;
  preview?: boolean;
}) {
  const [revealed, setRevealed] = useReveal(id);
  const [sheet, setSheet] = useState(false);
  const winner = award.winners[0];
  const all = [...award.winners, ...award.nominees].sort(byName);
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
                  Details
                </button>
                <ShareButton id={id} tone="dark" title={`${award.name} · The Retro Circuit's Golden D-Pad Awards`} />
              </span>
            )}
          </div>
          <RevealStage
            award={award}
            entries={all}
            revealed={revealed}
            facts={facts}
            preview={preview}
            gold
            slim
            cols="md:grid-cols-4"
            placeholder={GOLDEN_PLACEHOLDER}
          />
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {revealed ? `The Golden D-Pad goes to the ${names(award.winners)}` : ""}
      </p>
      {sheet && (
        <WhySheet
          award={award}
          facts={facts}
          preview={preview}
          onClose={() => setSheet(false)}
          placeholder={GOLDEN_PLACEHOLDER}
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
