"use client";

import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, Crown, X } from "lucide-react";
import Link from "../ui/HoverPrefetchLink";
import type { Award, Entry } from "../../lib/awards/editions";
import type { HandheldFacts } from "../../lib/awards/facts";
import { OwnerNote } from "./Slide";
import ShopButtons from "../shop/ShopButtons";
import AffiliateDisclosure from "../console/swiss/AffiliateDisclosure";

export const entryKey = (e: Entry) => `${e.brand ?? ""} ${e.name}`;
export const WHY_PLACEHOLDER = "Your words go here: two or three sentences on why it won.";

/** No buy buttons under an award that makes fun of the winner. */
const NO_SHOPS = new Set(["flop-of-the-year"]);

/** The handful of facts shown for a winner: on the slide after the reveal and in the pop-up. */
export function factRows(f: HandheldFacts | undefined, withWeight = true): [string, string][] {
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

/** One of three or more winners that share the pop-up's column: a slim row that leads to its specs. */
function WinnerRow({ entry, facts, badge }: { entry: Entry; facts?: HandheldFacts; badge: string }) {
  const image = entry.image ?? facts?.image;
  const inside = (
    <>
      <span className="relative shrink-0 w-14 h-12 md:w-[92px] md:h-[84px]">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="absolute inset-0 w-full h-full object-contain" />
        ) : (
          <span aria-hidden className="absolute inset-0 grid place-items-center font-pixel text-[20px]">{entry.name.slice(0, 2)}</span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="max-md:hidden flex items-center gap-1.5 mb-1 font-mono text-[12px]">
          <Crown aria-hidden className="w-3.5 h-3.5" strokeWidth={2.5} />
          {badge}
        </span>
        <span className="block font-black text-[17px] md:text-[20px] tracking-[-0.02em] leading-tight">
          {entry.brand && <span className="font-semibold md:block md:text-[14px] md:tracking-normal">{entry.brand} </span>}
          {entry.name}
        </span>
        {entry.note && <span className="block mt-0.5 font-mono text-[12px] leading-snug">{entry.note}</span>}
      </span>
      {entry.slug && <ArrowUpRight aria-hidden className="shrink-0 w-5 h-5 motion-safe:transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />}
    </>
  );
  const box = "group flex items-center gap-3 md:gap-4 px-4 py-2.5 md:px-6 md:py-3 bg-page text-surface-page border-b border-surface-card last:border-b-0";
  return entry.slug ? (
    <Link href={`/consoles/${entry.slug}`} aria-label={`${entry.brand ? `${entry.brand} ` : ""}${entry.name}: full specs`} className={`${box} focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-surface-page`}>
      {inside}
    </Link>
  ) : (
    <div className={box}>{inside}</div>
  );
}

/** The winner on gold: photo, then brand, name and note. A row on phones, a column from md up. */
function WinnerPanel({ entry, facts, badge, short }: { entry: Entry; facts?: HandheldFacts; badge: string; /** A shallower photo: two winners share the column, or there are no words beside it. */ short: boolean }) {
  const image = entry.image ?? facts?.image;
  return (
    <div className="flex md:flex-col bg-page text-surface-page border-b border-surface-card last:border-b-0">
      <div className={`relative grid place-items-center w-[38%] max-w-[170px] shrink-0 aspect-[4/3] md:w-auto md:max-w-none ${short ? "md:aspect-[5/2]" : "md:aspect-[2/1]"}`}>
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="absolute inset-[8%] w-[84%] h-[84%] object-contain" />
        ) : (
          <span aria-hidden className="font-pixel text-[28px]">{entry.name.slice(0, 2)}</span>
        )}
      </div>
      <div className="min-w-0 flex flex-col justify-center p-3 pr-4 md:px-6 md:pt-0 md:pb-5">
        <span className="flex items-center gap-1.5 font-mono text-[12px]">
          <Crown aria-hidden className="w-3.5 h-3.5" strokeWidth={2.5} />
          {badge}
        </span>
        <span className="mt-1.5 text-[22px] md:text-[28px] font-black tracking-[-0.03em] leading-[1.05]">
          {entry.brand && <span className="block font-semibold text-[0.62em] tracking-[-0.01em]">{entry.brand}</span>}
          {entry.name}
        </span>
        {entry.note && <span className="mt-1.5 font-mono text-ds-caption">{entry.note}</span>}
      </div>
    </div>
  );
}

/**
 * The pop-up behind "Read more" and "Details" (owner, 23 Dec: it needed improvements). The words
 * come first: on computers it sits in the middle of the screen with the winner and its facts on
 * the left and the owner's text on the right; on phones it comes up from the bottom as winner,
 * text, facts. The specs and shop buttons stay in view along the bottom edge.
 */
export function WhySheet({
  award,
  facts,
  onClose,
  label = award.tie ? "Why they won" : "Why it won",
  badge = "Winner",
  placeholder = WHY_PLACEHOLDER,
  preview = false,
}: {
  award: Award;
  facts: Record<string, HandheldFacts>;
  onClose: () => void;
  /** The heading over the words, e.g. "In the hall of fame". */
  label?: string;
  /** The small line with the crown over the winner's name. */
  badge?: string;
  placeholder?: string;
  /** Preview deployments show where unwritten words go; the live site leaves them out. */
  preview?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    close.current?.focus({ preventScroll: true });
    return () => opener?.focus?.({ preventScroll: true });
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Tab stays inside the pop-up while it's open.
  const onTab = (e: ReactKeyboardEvent) => {
    if (e.key !== "Tab" || !box.current) return;
    const stops = box.current.querySelectorAll<HTMLElement>("a[href], button, [tabindex='0']");
    const first = stops[0];
    const last = stops[stops.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
    }
  };

  const factsOf = (w: Entry) => (w.slug ? facts[w.slug] : undefined);
  const one = award.winners.length === 1 ? award.winners[0] : undefined;
  const rows = one ? factRows(factsOf(one)) : [];
  const shops = one && !NO_SHOPS.has(award.id) ? factsOf(one)?.shops : undefined;
  const why = award.why?.length ? award.why : null;
  const words = !!why || preview;

  // Rendered on <body>: inside the Golden D-Pad slide it inherited the gold slide's dark text and
  // was boxed in by the slide's entrance animation (an animated transform traps fixed elements).
  // It carries the page colour along, since that is set on the page's root.
  return createPortal(
    <div data-page="best" className="fixed inset-0 z-[60] flex items-end md:items-center justify-center md:p-8 text-fg font-sans">
      <button type="button" tabIndex={-1} aria-label="Close" onClick={onClose} className="absolute inset-0 bg-[rgba(10,10,12,0.86)] cursor-default" />
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={`${award.name}: ${label}`}
        onKeyDown={onTab}
        className={`relative w-full ${words ? "md:max-w-[980px]" : "md:max-w-[440px]"} max-h-[calc(92svh/var(--zoom))] md:max-h-[calc(88svh/var(--zoom))] flex flex-col bg-surface-card border-t md:border border-line-strong motion-safe:animate-[awards-sheet_0.35s_ease-out_both] md:motion-safe:animate-[awards-rise_0.25s_ease-out_both]`}
      >
        <div className="shrink-0 flex items-stretch justify-between h-12 border-b border-line">
          <p className="m-0 min-w-0 flex items-center gap-2.5 px-4 md:px-6 font-mono text-ds-label">
            <span aria-hidden className="shrink-0 w-2 h-2 bg-page" />
            <span className="truncate">{award.name}</span>
          </p>
          <button
            ref={close}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 grid place-items-center w-12 border-l border-line hover:bg-fg hover:text-surface-page"
          >
            <X className="w-5 h-5" aria-hidden />
          </button>
        </div>

        {/* Phones scroll the whole body, sideways ones too. From md up the winner stays put and the words scroll. */}
        <div
          className={`flex-1 min-h-0 overflow-y-auto overscroll-contain ${
            words ? "md:overflow-hidden md:grid md:grid-cols-[340px_minmax(0,1fr)] md:grid-rows-[auto_minmax(0,1fr)] md:[@media(max-height:560px)]:overflow-y-auto md:[@media(max-height:560px)]:grid-rows-[auto_auto]" : ""
          }`}
        >
          <div className={words ? "md:border-r md:border-line" : ""}>
            {award.winners.map((w) =>
              award.winners.length > 2 ? (
                <WinnerRow key={entryKey(w)} entry={w} facts={factsOf(w)} badge={badge} />
              ) : (
                <WinnerPanel key={entryKey(w)} entry={w} facts={factsOf(w)} badge={badge} short={award.winners.length > 1 || !words} />
              ),
            )}
          </div>
          {words && (
            <div
              // Focusable so the arrow keys can scroll a long text.
              tabIndex={0}
              className="px-4 py-6 md:px-10 md:py-9 md:col-start-2 md:row-start-1 md:row-span-2 md:overflow-y-auto md:[@media(max-height:560px)]:overflow-visible overscroll-contain"
            >
              <h4 className="m-0 font-pixel text-[13px] md:text-[14px] leading-relaxed text-page">{label}</h4>
              {why ? (
                why.map((p, i) => (
                  <p
                    key={i}
                    className={`m-0 max-w-[62ch] ${
                      i === 0
                        ? "mt-4 text-[18px] md:text-[20px] leading-[1.5] font-medium text-fg"
                        : "mt-4 md:mt-5 text-[16px] md:text-[17px] leading-[1.65] text-fg-secondary"
                    }`}
                  >
                    {p}
                  </p>
                ))
              ) : (
                <div className="mt-4">
                  <OwnerNote>{placeholder}</OwnerNote>
                </div>
              )}
              {/* While there is more to scroll, the words fade out at the bottom edge. At the end of the
                  text this sits under it, in the padding. */}
              <div aria-hidden className="pointer-events-none sticky bottom-0 md:-bottom-9 h-16 -mb-6 md:-mb-9 bg-gradient-to-t from-surface-card to-transparent" />
            </div>
          )}
          {(rows.length > 0 || shops) && (
            <div className={`px-4 pb-5 md:px-6 md:py-3 ${words ? "max-md:border-t max-md:border-line max-md:pt-3 md:col-start-1 md:row-start-2 md:overflow-y-auto md:[@media(max-height:560px)]:overflow-visible md:border-r md:border-line" : "pt-2"}`}>
              <dl className="m-0">
                {rows.map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-4 py-2 md:py-1.5 border-b border-line last:border-b-0">
                    <dt className="shrink-0 font-mono text-ds-caption text-fg-muted">{k}</dt>
                    <dd className="m-0 text-right text-ds-body font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
              {shops && <AffiliateDisclosure compact className={words ? "mt-2 md:hidden" : "mt-2"} />}
            </div>
          )}
        </div>

        {(one?.slug || shops) && (
          <div className="shrink-0 flex items-center justify-between gap-8 px-4 py-3 md:px-6 border-t border-line">
            {/* Next to the shop buttons, where Amazon wants it. Phones have it under the facts. */}
            {shops && words && <AffiliateDisclosure compact className="max-md:hidden max-w-[56ch]" />}
            <div className="max-md:flex-1 md:shrink-0 md:ml-auto grid grid-flow-col auto-cols-fr md:auto-cols-max gap-2">
            {one?.slug && (
              <Link
                href={`/consoles/${one.slug}`}
                className="flex items-center justify-center gap-1.5 px-3 md:px-5 py-3 border border-fg-muted font-mono text-ds-label whitespace-nowrap hover:bg-fg hover:text-surface-page"
              >
                Full specs <ArrowUpRight className="w-4 h-4" aria-hidden />
              </Link>
            )}
            {shops && one && (
              <ShopButtons
                shops={shops}
                placement="awards_sheet"
                product={one.name}
                price={factsOf(one)?.price}
                className={shops.length > 1 ? "max-md:col-span-2" : ""}
              />
            )}
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
