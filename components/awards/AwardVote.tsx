"use client";

import { useEffect, useState } from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { trackAwards } from "../../lib/awards/track";

/*
 * "Do you agree?" under each award, after the reveal. No login: the browser keeps a random
 * voter id, so it's one vote per award per browser (a second tap changes it). Votes go straight
 * to Supabase through two functions (supabase/migrations/20261219000000_award_votes.sql), so they
 * cost no Vercel compute. The counts load once per visit for every award.
 */

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const VOTER_KEY = "trc-awards-voter";
const MINE_KEY = "trc-awards-votes";

type Count = { yes: number; votes: number };
type Row = { award: string; yes: number | string; votes: number | string };

let counts: Promise<Record<string, Count>> | null = null;

function rpc<T>(fn: string, body: object): Promise<T> {
  return fetch(`${URL_}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: KEY ?? "", Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));
}

function edition(): number {
  return Number(/\/awards\/(\d{4})/.exec(window.location.pathname)?.[1] ?? 0);
}

function allCounts(): Promise<Record<string, Count>> {
  counts ??= rpc<Row[]>("award_vote_counts", { p_edition: edition() })
    .then((rows) => Object.fromEntries(rows.map((r) => [r.award, { yes: Number(r.yes), votes: Number(r.votes) }])))
    .catch(() => ({}));
  return counts;
}

function voter(): string {
  let id = localStorage.getItem(VOTER_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(VOTER_KEY, id);
  }
  return id;
}

function mine(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(MINE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function AwardVote({ id, tone = "dark" }: { id: string; /** `gold` on the Golden D-Pad slide. */ tone?: "dark" | "gold" }) {
  const [vote, setVote] = useState<boolean | null>(null);
  const [count, setCount] = useState<Count | null>(null);

  useEffect(() => {
    let live = true;
    allCounts().then((c) => {
      if (!live) return;
      // A vote cast before the counts arrived keeps its own numbers.
      setVote((v) => v ?? mine()[id] ?? null);
      setCount((n) => n ?? c[id] ?? { yes: 0, votes: 0 });
    });
    return () => {
      live = false;
    };
  }, [id]);

  const cast = (agree: boolean) => {
    if (!URL_ || !KEY) return;
    setVote(agree);
    const before = vote;
    // Show the result at once; the server's numbers replace it when they arrive.
    setCount((c) => {
      const base = c ?? { yes: 0, votes: 0 };
      if (before === null) return { yes: base.yes + (agree ? 1 : 0), votes: base.votes + 1 };
      if (before === agree) return base;
      return { yes: base.yes + (agree ? 1 : -1), votes: base.votes };
    });
    localStorage.setItem(MINE_KEY, JSON.stringify({ ...mine(), [id]: agree }));
    trackAwards(`vote-${id}`);
    rpc<Row[]>("vote_award", { p_edition: edition(), p_award: id, p_voter: voter(), p_agree: agree })
      .then((rows) => rows[0] && setCount({ yes: Number(rows[0].yes), votes: Number(rows[0].votes) }))
      .catch(() => {});
  };

  const btn = (agree: boolean) => {
    const on = vote === agree;
    const look =
      tone === "gold"
        ? on
          ? "bg-surface-page text-page border-surface-page"
          : "border-[rgba(10,10,12,0.45)] hover:bg-surface-page hover:text-page"
        : on
          ? "bg-fg text-surface-page border-fg"
          : "border-line-strong text-fg-secondary hover:border-fg hover:text-fg";
    const Icon = agree ? ThumbsUp : ThumbsDown;
    return (
      <button
        type="button"
        onClick={() => cast(agree)}
        aria-pressed={on}
        aria-label={agree ? "I agree" : "I disagree"}
        className={`grid place-items-center w-10 h-10 md:w-11 md:h-11 border ${look}`}
      >
        <Icon className="w-4 h-4" aria-hidden />
      </button>
    );
  };

  const pct = count && count.votes > 0 ? Math.round((count.yes / count.votes) * 100) : null;
  return (
    <div className="flex items-center gap-2 min-w-0">
      <span className={`font-mono text-ds-caption whitespace-nowrap ${tone === "gold" ? "" : "text-fg-muted"}`} aria-live="polite">
        {vote === null || pct === null ? "Agree?" : `${pct}% agree`}
        {vote !== null && count && count.votes > 0 && <span className="hidden sm:inline"> · {count.votes.toLocaleString("en-US")} {count.votes === 1 ? "vote" : "votes"}</span>}
      </span>
      {btn(true)}
      {btn(false)}
    </div>
  );
}
