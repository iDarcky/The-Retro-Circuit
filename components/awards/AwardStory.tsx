"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, Check, Crown, Share2 } from "lucide-react";
import { tieName, type Award, type Entry } from "../../lib/awards/editions";
import type { HandheldFacts } from "../../lib/awards/facts";
import { AWARDS_REPAINT, REVEAL_SLIDE } from "./AwardsDPad";
import { Trophy } from "./Trophy";
import { OwnerNote } from "./Slide";
import { WHY_PLACEHOLDER, WhySheet, entryKey as key, factRows } from "./AwardSheet";
import { trackAwards } from "../../lib/awards/track";
import { AwardVote } from "./AwardVote";

const byName = (a: Entry, b: Entry) => key(a).localeCompare(key(b));
const names = (list: Entry[]) => list.map((e) => `${e.brand ? `${e.brand} ` : ""}${e.name}`).join(", ").replace(/, ([^,]*)$/, " and $1");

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
  /** `gold` on the gold slide. */
  tone?: "outline" | "gold";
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
    tone === "gold"
      ? "border border-[rgba(10,10,12,0.45)] hover:bg-surface-page hover:text-page"
      : "border border-line-strong text-fg-secondary hover:border-fg hover:text-fg";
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
            className={`absolute left-[11%] w-[78%] object-contain ${
              // From md up the "Winner" bar covers the top of the photo.
              won ? "top-[11%] h-[78%] md:top-[18%] md:h-[76%]" : "top-[11%] h-[78%]"
            } ${state === "lost" ? "grayscale" : ""}`}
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

/** The winner's facts beside it on the slide. Phones get them on one line instead, see WhyBlock. */
function FactsBlock({ rows, gold, note, wide = false }: { rows: [string, string][]; gold: boolean; note?: string; /** Side by side, under a wide text. */ wide?: boolean }) {
  if (!rows.length && !note) return null;
  return (
    <div className="w-full">
      {!wide && <p className={`m-0 mb-3 font-mono text-ds-caption ${gold ? "text-surface-page/70" : "text-page"}`}>The facts</p>}
      {note && <p className={`m-0 mb-2 font-semibold text-ds-body ${gold ? "text-surface-page" : "text-fg"}`}>{note}</p>}
      <dl className={`m-0 ${wide ? "flex flex-wrap gap-x-8 gap-y-2" : "grid grid-cols-2 md:grid-cols-1 gap-x-4 gap-y-2.5"}`}>
        {rows.map(([k, v]) => (
          <div key={k} className="min-w-0">
            <dt className={`font-mono text-ds-caption ${gold ? "text-surface-page/60" : "text-fg-muted"}`}>{k}</dt>
            <dd className={`m-0 truncate text-ds-body ${gold ? "text-surface-page" : "text-fg"}`}>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Opens the pop-up. "Read more", and the slide's main button, when the words were cut. */
function MoreButton({ cut, gold, onOpen, className }: { cut: boolean; gold: boolean; onOpen: () => void; className: string }) {
  const tone = gold
    ? "bg-surface-page text-fg hover:bg-surface-raised"
    : cut
      ? "bg-violet-600 hover:bg-violet-500 text-white"
      : "border border-fg-muted hover:bg-fg hover:text-surface-page";
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      className={`group shrink-0 inline-flex items-center gap-2 h-10 md:h-11 px-4 md:px-5 font-mono text-ds-label ${tone} ${className}`}
    >
      {cut ? "Read more" : "Details"}
      {cut && <ArrowRight aria-hidden className="w-4 h-4 motion-safe:transition-transform group-hover:translate-x-0.5" />}
    </button>
  );
}

/**
 * The owner's words on the slide: as much as there is room for, all paragraphs in a row. When
 * there is more, the last lines fade out above the "Read more" button (owner, 23 Dec: with only
 * the first paragraph showing, nothing said that the text goes on). It fits itself to the space
 * left in its `data-words` box, so a text of any length never makes the slide taller than the
 * screen.
 */
function Teaser({ text, gold, large, cut, onCut }: { text: string[]; gold: boolean; large: boolean; cut: boolean; onCut: (cut: boolean) => void }) {
  const words = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = words.current;
    const box = el?.closest<HTMLElement>("[data-words]");
    const slide = el?.closest<HTMLElement>("[data-awards-slide]");
    if (!el || !box || !slide) return;
    const fit = () => {
      el.style.maxHeight = "none";
      const full = el.scrollHeight;
      let height = el.clientHeight;
      // In the page's flow (a one-pick award on a phone) the text pushes the slide taller than the
      // screen instead of filling a set space: take that back.
      if (getComputedStyle(box).position !== "absolute") {
        height -= Math.max(0, slide.offsetHeight - parseFloat(getComputedStyle(slide).minHeight));
      }
      const line = parseFloat(getComputedStyle(el).lineHeight);
      height = Math.max(3 * line, height);
      const more = full > height + 1;
      if (more) {
        // Stopping exactly where a paragraph ends would look like the end of the text: stop in the
        // middle of its last sentence instead.
        const top = el.getBoundingClientRect().top;
        const scale = el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1;
        for (const p of Array.from(el.children)) {
          const end = (p.getBoundingClientRect().bottom - top) / scale;
          if (end <= height + 1 && end + 1.7 * line > height && end > 3 * line) height = end - line;
        }
      }
      el.style.maxHeight = `${height}px`;
      onCut(more);
    };
    fit();
    document.fonts?.ready.then(fit);
    const seen = new ResizeObserver(fit);
    seen.observe(box);
    window.addEventListener("resize", fit);
    return () => {
      seen.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [text, onCut]);
  return (
    <div
      ref={words}
      className={`min-h-0 max-w-[62ch] overflow-hidden text-[15px] leading-[1.45] md:text-ds-body md:leading-[1.6] ${large ? "lg:text-[19px] lg:leading-[1.55]" : ""} ${gold ? "text-surface-page" : "text-fg"} ${cut ? "[mask-image:linear-gradient(to_bottom,#000_calc(100%-4em),transparent)]" : ""}`}
    >
      {text.map((p, i) => (
        <p key={i} className={`m-0 [text-wrap:pretty] ${i ? "mt-[0.7em]" : ""}`}>{p}</p>
      ))}
    </div>
  );
}

/** "Why it won" on the slide. On phones (and tablets, for a one-pick award) the facts go first, on one line. */
function WhyBlock({
  award,
  rows,
  preview,
  gold,
  placeholder,
  large = false,
  cut,
  onCut,
  onOpen,
}: {
  award: Award;
  rows: [string, string][];
  preview: boolean;
  gold: boolean;
  placeholder: string;
  /** Bigger text from lg up, for the two columns beside a one-pick winner. */
  large?: boolean;
  /** Whether the words had to be cut to fit. */
  cut: boolean;
  onCut: (cut: boolean) => void;
  /** Opens the pop-up with all the words. */
  onOpen: () => void;
}) {
  const why = award.why;
  return (
    <>
      {rows.length > 0 && (
        <p className={`${large ? "lg:hidden" : "md:hidden"} shrink-0 m-0 mb-3 truncate font-mono text-ds-caption ${gold ? "text-surface-page/80" : "text-fg-secondary"}`}>
          {rows.slice(0, 3).map(([, v]) => v).join(" · ")}
        </p>
      )}
      {(why || preview) && (
        <p className={`shrink-0 m-0 mb-1.5 md:mb-3 font-mono text-ds-caption ${gold ? "text-surface-page/70" : "text-page"}`}>{award.tie ? <><span className="md:hidden">It&apos;s a {tieName(award)}</span><span className="max-md:hidden">Why they won</span></> : "Why it won"}</p>
      )}
      {/* Without the owner's words, previews show where they go and the live site shows nothing. */}
      {why ? (
        <>
          <Teaser text={why} gold={gold} large={large} cut={cut} onCut={onCut} />
          {/* Phones have it in the row below, which leaves the words two more lines. So does a tie. */}
          {!award.tie && <MoreButton cut={cut} gold={gold} onOpen={onOpen} className="max-md:hidden self-start mt-3" />}
        </>
      ) : preview ? (
        <OwnerNote>{placeholder}</OwnerNote>
      ) : null}
    </>
  );
}

/**
 * The row under the tiles (owner, 23 Dec: the buttons and votes used to sit between the title and
 * the winner). Before the reveal it holds the reveal button. After it: the votes and share, and
 * on the right the way to the pop-up (from md up, an award with words has that right under them).
 */
function ActionRow({
  id,
  title,
  revealed,
  label,
  revealLabel,
  onReveal,
  onOpen,
  cut,
  words,
  gold = false,
}: {
  id: string;
  title: string;
  revealed: boolean;
  /** Leads into the reveal button, on the finale. */
  label?: string;
  revealLabel: string;
  onReveal: () => void;
  onOpen: () => void;
  /** The words on the slide had to be cut to fit. */
  cut: boolean;
  /** The award has words, with their own button from md up. */
  words: boolean;
  gold?: boolean;
}) {
  if (!revealed) {
    return (
      // From md up the button sits in the middle, where nothing replaces it after the reveal, so a
      // double click can't land on a vote. (The bottom right corner belongs to the d-pad.)
      <div className={`flex items-center gap-3 mt-3 md:mt-4 ${label ? "justify-between md:grid md:grid-cols-[1fr_auto_1fr]" : "justify-center"}`}>
        {label && (
          <p className={`m-0 ${gold ? "text-[clamp(16px,1.6vw,22px)] font-bold tracking-[-0.01em]" : "font-mono text-ds-caption text-fg-muted"}`}>{label}</p>
        )}
        <button
          type="button"
          onClick={onReveal}
          className={`shrink-0 h-10 md:h-11 px-4 md:px-5 bg-violet-600 hover:bg-violet-500 text-white font-mono text-ds-label ${label ? "" : "max-md:w-full"}`}
        >
          {revealLabel}
        </button>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between gap-3 mt-3 md:mt-4 motion-safe:animate-[awards-actions_0.4s_ease-out_0.8s_both]">
      <div className="flex items-center gap-2 min-w-0">
        <AwardVote id={id} tone={gold ? "gold" : "dark"} />
        <ShareButton id={id} tone={gold ? "gold" : "outline"} title={`${title} · The Retro Circuit's Golden D-Pad Awards`} />
      </div>
      <div className={`shrink-0 md:w-[calc(var(--words)-1.5rem)] ${words ? "md:hidden" : ""}`}>
        <MoreButton cut={cut} gold={gold} onOpen={onOpen} className="" />
      </div>
    </div>
  );
}

/**
 * The nominees, and the reveal (owner, 19 Dec): the other nominees fade away, the winner glides
 * to the middle, then its facts appear on one side and why it won on the other. On phones it glides
 * to the top instead, which leaves the words twice the room (23 Dec). Every tile keeps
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
  cut,
  onCut,
  onOpen,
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
  /** Whether the words had to be cut to fit. */
  cut: boolean;
  onCut: (cut: boolean) => void;
  onOpen: () => void;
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
      for (const v of ["--wx", "--wy", "--fl", "--fr", "--fb"]) el.style.removeProperty(v);
      return;
    }
    const place = () => {
      const slots = Array.from(el.querySelectorAll<HTMLElement>(":scope > [data-slot]"));
      const w = slots[winIdx];
      if (!w) return;
      // A row of tiles (md up) centres the winner across; a column (phones) puts it first.
      const across = slots.some((x) => x.offsetLeft !== slots[0].offsetLeft);
      const left = across ? (el.clientWidth - w.offsetWidth) / 2 : w.offsetLeft;
      const top = across ? w.offsetTop : slots[0].offsetTop;
      el.style.setProperty("--wx", `${left - w.offsetLeft}px`);
      el.style.setProperty("--wy", `${top - w.offsetTop}px`);
      // The space left on each side of the winner, for its facts and its words. The winner's
      // tile can be taller than the others (its name is bigger), so this is measured, not shared out.
      el.style.setProperty("--fl", `${left}px`);
      el.style.setProperty("--fr", `${el.clientWidth - left - w.offsetWidth}px`);
      el.style.setProperty("--fb", `${el.clientHeight - top - w.offsetHeight}px`);
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [revealed, stage, winIdx]);

  const flank = "absolute flex flex-col overflow-hidden md:inset-y-0 motion-safe:animate-[awards-rise_0.5s_ease-out_0.75s_both]";
  const rows = factRows(f, false).slice(0, 4);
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
          <div className={`${flank} max-md:hidden md:left-0 md:w-[var(--fl,33%)] md:pr-6 md:text-right`}>
            <FactsBlock rows={rows} gold={gold} note={winner.note} />
          </div>
          <div data-words className={`${flank} max-md:inset-x-0 max-md:bottom-0 max-md:h-[var(--fb,66%)] max-md:pt-3 md:right-0 md:w-[var(--fr,33%)] md:pl-6`}>
            <WhyBlock award={award} rows={rows} preview={preview} gold={gold} placeholder={placeholder} cut={cut} onCut={onCut} onOpen={onOpen} />
          </div>
        </>
      )}
    </div>
  );
}

/**
 * A tie (owner, 24 Dec: the Best display went to three handhelds). Before the reveal it's a row of
 * nominees like any other. On reveal nobody fades: they all turn gold and shrink into a row of
 * winners, each with what it's best for, and the words take the room below. The first grid stays
 * in place, unseen, so the slide keeps its height and nothing jumps.
 */
function TieStage({
  award,
  entries,
  revealed,
  facts,
  preview,
  cut,
  onCut,
  onOpen,
}: {
  award: Award;
  entries: Entry[];
  revealed: boolean;
  facts: Record<string, HandheldFacts>;
  preview: boolean;
  cut: boolean;
  onCut: (cut: boolean) => void;
  onOpen: () => void;
}) {
  const cols = entries.length > 2 ? "md:grid-cols-3" : "md:grid-cols-2";
  return (
    <div className="relative">
      <div aria-hidden={revealed || undefined} className={`grid grid-cols-1 ${cols} pl-px pt-px ${revealed ? "invisible" : ""}`}>
        {entries.map((e) => (
          <Tile key={key(e)} entry={e} facts={e.slug ? facts[e.slug] : undefined} state="idle" />
        ))}
      </div>
      {revealed && (
        <div className="absolute inset-0 flex flex-col">
          <ul className={`shrink-0 m-0 p-0 list-none grid grid-cols-1 ${cols} gap-1.5 max-md:[@media(max-height:620px)]:gap-1 md:gap-3`}>
            {entries.map((e, i) => {
              const image = e.image ?? (e.slug ? facts[e.slug]?.image : undefined);
              return (
                <li
                  key={key(e)}
                  style={{ animationDelay: `${i * 0.12}s` }}
                  className="min-w-0 flex items-center gap-3 md:gap-4 h-[52px] max-md:[@media(max-height:620px)]:h-11 md:h-[116px] px-3 md:px-4 bg-page text-surface-page motion-safe:animate-[awards-pop_0.5s_ease-out_both]"
                >
                  <span className="relative shrink-0 w-12 md:w-[24%] lg:w-[32%] h-[84%]">
                    {image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={image} alt="" className="absolute inset-0 w-full h-full object-contain" />
                    ) : (
                      <span aria-hidden className="absolute inset-0 grid place-items-center font-pixel text-[18px]">{e.name.slice(0, 2)}</span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="max-md:hidden block font-mono text-ds-caption">{e.brand}</span>
                    <span className="block max-md:truncate font-black text-[16px] md:text-ds-heading leading-tight">
                      <span className="md:hidden font-semibold">{e.brand} </span>
                      {e.name}
                    </span>
                    {e.note && <span className="block md:mt-1.5 max-md:truncate font-mono text-[12px] leading-snug">{e.note}</span>}
                  </span>
                  <Crown aria-hidden className="shrink-0 md:max-lg:hidden md:self-start md:mt-4 w-4 h-4" strokeWidth={2.5} />
                  <span className="sr-only">(winner)</span>
                </li>
              );
            })}
          </ul>
          <div className={`flex-1 min-h-0 grid md:grid-cols-3 md:gap-x-3 [grid-template-rows:minmax(0,1fr)] motion-safe:animate-[awards-rise_0.5s_ease-out_0.75s_both]`}>
            <p className="max-md:hidden m-0 pt-5 font-black tracking-[-0.03em] leading-[1.05] text-[clamp(24px,2.4vw,34px)]">
              It&apos;s a
              <br />
              <span className="text-page">{tieName(award)}</span>
            </p>
            <div className="relative min-w-0 md:col-span-2">
              <div data-words className="absolute inset-0 flex flex-col pt-3 md:pt-5">
                <WhyBlock award={award} rows={[]} preview={preview} gold={false} placeholder={WHY_PLACEHOLDER} cut={cut} onCut={onCut} onOpen={onOpen} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * One award as a full-screen story: the award's name big on top, the nominees as photo tiles
 * below. Reveal (owner, 19 Dec): the other nominees fade, the winner glides to the middle, and
 * its facts and why it won appear beside it. A one-pick award opens its seal the same way, with
 * the words beside the winner. The button under the words opens the pop-up (all the words, the shops
 * and the full specs link); the row under the tiles holds the reveal button, then the votes.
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
  const [cut, setCut] = useState(false);
  const closeSheet = useCallback(() => setSheet(false), []);
  const openSheet = () => {
    trackAwards(`why-${id}`);
    setSheet(true);
  };
  const sealed = award.nominees.length === 0 && !award.tie;
  const entries = sealed
    ? award.winners
    : [...award.winners, ...award.nominees].sort(byName);
  const single = award.winners[0];
  const singleFacts = award.winners.length === 1 && single?.slug ? facts[single.slug] : undefined;
  const singleRows = factRows(singleFacts, false).slice(0, 4);
  // A sealed award, once open, sets one winner beside two columns of words, or two beside one.
  const n = sealed ? (revealed ? 3 : 1) : entries.length;
  // The width of the words' column (RevealStage centres the winner), for the button under them.
  const wordsShare = sealed ? (entries.length > 1 ? 1 / 3 : 2 / 3) : (n - 1) / (2 * n);
  // The tiles take the width the screen's height allows: each tile is a 4:3 photo plus about
  // 72px of name, under roughly 360px of bars, title and buttons (a subtitle is one more line).
  // Capped at 400px a tile; never under 190px, so a phone held sideways scrolls instead.
  const gridWidth = `min(100%, ${n * 400}px, max(${n * 190}px, ${n} * (100svh / var(--zoom) - ${award.subtitle ? 456 : 430}px) * 4 / 3))`;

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
        // A tie sets its words under the second and third winner, with no indent.
        style={{ "--grid-w": gridWidth, "--words": award.tie ? "calc(200% / 3 + 1.25rem)" : `${wordsShare * 100}%` } as CSSProperties}
      >
        {sealed && !revealed ? (
          // As tall as the winner's tile that replaces it: a 4:3 photo plus its name.
          <div className="border border-dashed border-line-strong bg-surface-card md:pb-[72px]">
            <div className="aspect-[2/1] md:aspect-[4/3] grid content-center justify-items-center gap-3 text-center p-6 md:translate-y-9">
              <Trophy finish="gold" className="w-16 h-auto opacity-40" />
              <span className="font-mono text-ds-label text-fg-muted">
                Sealed until the reveal
              </span>
            </div>
          </div>
        ) : sealed ? (
          <div className="grid grid-cols-1 md:grid-cols-3 pl-px pt-px">
            {entries.map((e) => (
              <Tile key={key(e)} entry={e} facts={e.slug ? facts[e.slug] : undefined} state="won" />
            ))}
            <div className={`relative min-w-0 ${entries.length > 1 ? "" : "md:col-span-2"}`}>
              <div data-words className="flex flex-col pt-3 md:pt-0 md:absolute md:inset-y-0 md:left-6 md:right-0 motion-safe:animate-[awards-rise_0.5s_ease-out_0.35s_both]">
                <WhyBlock award={award} rows={singleRows} preview={preview} gold={false} placeholder={WHY_PLACEHOLDER} large={entries.length === 1} cut={cut} onCut={setCut} onOpen={openSheet} />
                {singleRows.length > 0 && (
                  <div className="max-lg:hidden shrink-0 pt-5">
                    <FactsBlock rows={singleRows} gold={false} wide />
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : award.tie ? (
          <TieStage award={award} entries={entries} revealed={revealed} facts={facts} preview={preview} cut={cut} onCut={setCut} onOpen={openSheet} />
        ) : (
          <RevealStage
            award={award}
            entries={entries}
            revealed={revealed}
            facts={facts}
            preview={preview}
            cut={cut}
            onCut={setCut}
            onOpen={openSheet}
            cols={entries.length >= 3 ? "md:grid-cols-3" : entries.length === 2 ? "md:grid-cols-2" : ""}
          />
        )}
        <ActionRow
          id={id}
          title={award.name}
          revealed={revealed}
          revealLabel={sealed && award.winners.length > 1 ? "Reveal the winners" : "Reveal the winner"}
          onReveal={() => setRevealed(true)}
          onOpen={openSheet}
          cut={cut}
          words={!!award.why && !award.tie}
        />
      </div>
      <span className="sr-only">
        {chapter}, award {index + 1} of {total}
      </span>
      <p className="sr-only" aria-live="polite">
        {revealed ? `${award.tie ? `A ${tieName(award)}` : award.winners.length > 1 ? "The winners" : "The winner"}: ${names(award.winners)}` : ""}
      </p>
      {sheet && (
        <WhySheet award={award} facts={facts} preview={preview} onClose={closeSheet} />
      )}
    </div>
  );
}

const GOLDEN_PLACEHOLDER =
  "Your words go here: why it's the handheld of the year. Worth saying why it beats the Pocket Nova overall, since the Nova shares best display and won best retro performance.";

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
  const [cut, setCut] = useState(false);
  const closeSheet = useCallback(() => setSheet(false), []);
  const winner = award.winners[0];
  const all = [...award.winners, ...award.nominees].sort(byName);
  const n = all.length;
  const openSheet = () => {
    trackAwards(`why-${id}`);
    setSheet(true);
  };
  const gridWidth = `min(100%, ${n * 330}px, max(${n * 190}px, ${n} * (100svh / var(--zoom) - 430px) * 4 / 3))`;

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
          style={{ "--grid-w": gridWidth, "--words": `${((n - 1) / (2 * n)) * 100}%` } as CSSProperties}
        >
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
            cut={cut}
            onCut={setCut}
            onOpen={openSheet}
          />
          <ActionRow
            id={id}
            title={award.name}
            revealed={revealed}
            label="And the Golden D-Pad goes to..."
            revealLabel="Open the envelope"
            onReveal={() => setRevealed(true)}
            onOpen={openSheet}
            cut={cut}
            words={!!award.why}
            gold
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
          onClose={closeSheet}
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
