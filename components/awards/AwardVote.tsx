"use client";

import { useEffect, useState } from "react";
import { Heart, ThumbsDown } from "lucide-react";
import { trackAwards } from "../../lib/awards/track";

/*
 * A heart and a thumbs down under each award, after the reveal (owner's pick). No login: the
 * browser keeps a random voter id, so it's one vote per award per browser. Tapping the other
 * button switches the vote; tapping the same one again takes it back. Votes go straight to
 * Supabase through two functions (supabase/migrations/20261219000000_award_votes.sql), so they
 * cost no Vercel compute. The counts load once per visit for every award.
 */

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const VOTER_KEY = "trc-awards-voter";
const MINE_KEY = "trc-awards-votes";

type Count = { likes: number; dislikes: number };
type Row = { award: string; likes: number | string; dislikes: number | string };
type Vote = boolean | null;

const ZERO: Count = { likes: 0, dislikes: 0 };
const toCount = (r: Row): Count => ({ likes: Number(r.likes), dislikes: Number(r.dislikes) });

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
    .then((rows) => Object.fromEntries(rows.map((r) => [r.award, toCount(r)])))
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

function remember(id: string, v: Vote) {
  const all = mine();
  if (v === null) delete all[id];
  else all[id] = v;
  localStorage.setItem(MINE_KEY, JSON.stringify(all));
}

/** The counts after moving one vote from `from` to `to` (either may be "no vote"). */
function move(c: Count, from: Vote, to: Vote): Count {
  const n = { ...c };
  if (from === true) n.likes = Math.max(0, n.likes - 1);
  if (from === false) n.dislikes = Math.max(0, n.dislikes - 1);
  if (to === true) n.likes += 1;
  if (to === false) n.dislikes += 1;
  return n;
}

export function AwardVote({ id, tone = "dark" }: { id: string; /** `gold` on the Golden D-Pad slide. */ tone?: "dark" | "gold" }) {
  const [vote, setVote] = useState<Vote>(null);
  const [count, setCount] = useState<Count | null>(null);

  useEffect(() => {
    let live = true;
    allCounts().then((c) => {
      if (!live) return;
      // A vote cast before the counts arrived keeps its own numbers.
      setVote((v) => v ?? mine()[id] ?? null);
      setCount((n) => n ?? c[id] ?? ZERO);
    });
    return () => {
      live = false;
    };
  }, [id]);

  const cast = (liked: boolean) => {
    if (!URL_ || !KEY) return;
    const before = vote;
    const next: Vote = before === liked ? null : liked;
    setVote(next);
    // Show the result at once; the server's numbers replace it when they arrive.
    setCount((c) => move(c ?? ZERO, before, next));
    remember(id, next);
    if (next !== null) trackAwards(`${next ? "heart" : "thumbs-down"}-${id}`);
    rpc<Row[]>("vote_award", { p_edition: edition(), p_award: id, p_voter: voter(), p_liked: next })
      .then((rows) => rows[0] && setCount(toCount(rows[0])))
      .catch(() => {});
  };

  const btn = (liked: boolean) => {
    const on = vote === liked;
    const n = count ? (liked ? count.likes : count.dislikes) : 0;
    const look =
      tone === "gold"
        ? on
          ? "bg-surface-page text-page border-surface-page"
          : "border-[rgba(10,10,12,0.45)] hover:bg-surface-page hover:text-page"
        : on
          ? liked
            ? "border-status-error text-status-error"
            : "bg-fg text-surface-page border-fg"
          : "border-line-strong text-fg-secondary hover:border-fg hover:text-fg";
    const Icon = liked ? Heart : ThumbsDown;
    const word = liked ? "Love this pick" : "Not this pick";
    return (
      <button
        type="button"
        onClick={() => cast(liked)}
        aria-pressed={on}
        aria-label={n > 0 ? `${word}, ${n.toLocaleString("en-US")}` : word}
        title={word}
        className={`inline-flex items-center justify-center gap-1.5 h-10 md:h-11 min-w-10 md:min-w-11 px-2.5 border ${look}`}
      >
        <Icon className="w-4 h-4 shrink-0" fill={on && liked ? "currentColor" : "none"} aria-hidden />
        {n > 0 && <span className="font-mono text-ds-caption tabular-nums">{n.toLocaleString("en-US")}</span>}
      </button>
    );
  };

  return (
    <div className="flex items-center gap-2 min-w-0">
      {btn(true)}
      {btn(false)}
    </div>
  );
}
