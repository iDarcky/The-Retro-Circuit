# THE RETRO CIRCUIT — Claude Context

## Project Overview
Retro handheld gaming device comparison engine. Solo PM project, shipped via AI agents.
Pre-alpha v0.5.5 · 462 consoles (85 published, 372 draft) · 519 variants · 99 brands · Live at theretrocircuit.com

---

## Tech Stack
- **Framework:** Next.js 16, React 19, TypeScript 5, App Router
- **Database:** Supabase (PostgreSQL + Auth + RLS)
- **Styling:** Tailwind CSS 3
- **Package manager:** pnpm
- **Hosting:** Vercel (Analytics + Speed Insights)
- **Email:** Resend
- **Rate limiting:** Upstash Redis (Vercel KV)
- **Validation:** Zod · **Icons:** lucide-react

## Commands
```bash
pnpm dev      # Dev server → localhost:3000
pnpm build    # Production build
pnpm lint     # ESLint
```

---

## Design system (Dec 2026): readable, flat, colourful, "Apple meets 1990s Nintendo"

The console page got an easier look first (#419); the owner then asked for "the whole site in this new
design" (24 Dec 2026). The living reference is `/design` (admins only). Everything is in `components/look`:
tokens in `look.css`, class strings in `styles.ts`, building blocks in `Look.tsx`.
**The admin and the awards slides keep the older look** (tokens in `app/globals.css`, Geist, `text-ds-*`):
`components/admin/shell`, `components/awards`, `buttonClass` from `components/ds`. The header, sidebar and
bottom dock are shared by both.

### Working rules (from the owner)
- **Change only what was asked.** No unrequested redesigns or "while I was there" tweaks.
  The header nav bar and sidebar stay exactly as they are unless the owner names them.
- **Show a preview or mockup before any sizeable visible change**, then build. Check
  desktop and mobile end to end before calling it done.
- **Sentence case everywhere**: titles, buttons, labels, nav. No forced capitals, no
  tracked-out caps eyebrows, no "01 / 02" counters.

### How a public page is built
- `<Look page tone>` is the page root. It sets `data-look`, and the tokens only apply inside it. It is
  `relative` on purpose: `sr-only` text otherwise escapes the scroll area and jump links push the header
  off screen. Anything portalled to `<body>` (dialogs, search) needs its own `data-look` and `READ`.
- `<Band>` is the coloured top: title, one line of what the page is, and something standing on its bottom
  edge (mascots, a `PixelScene`, Bit, a photo). Below it the page is dark, and only links pick the colour up.
- `<Section id title>` for each block. Columns: `COLUMN` (1120px) everywhere, `WIDE` (1360px) for the
  Consoles and Fabricators lists.

**One colour per page** (`tone`): Finder, credits, errors and the homepage's links lavender (`violet`), Consoles cyan, best-of
yellow, Fabricators mint, News and About peach, Terms rose, Privacy blue. VS Mode is split blue / red
(`components/arena-v2/vs.css`, `data-side="a|b"`). A handheld wears the colour of its **kind** (`data-kind`):
emulation lavender, original green, PC blue, FPGA peach, on its own page and on every photo `Tile`.

### Rules
- **Type**: `font-read` (Atkinson Hyperlegible Next) for everything, 18px text, **nothing under 16px**. Big
  extrabold titles (`h1`, `h2`, `h3` in `styles.ts`). Pixel letters (`font-pixel`) only on
  the VS badge and labels, the Finder's answer letters, and small numbers.
- **Square and flat**: no rounded corners, shadows, glows, glass or gradients. The homepage's glass shelf and pixel worlds
  are the owner's own exceptions.
- **Buttons**: `button.main` (violet on every page), `button.line` (quiet), and on the colour `button.band` /
  `button.bandLine`. Tap targets are 44px or more. Links in text are underlined (`inlineLink`).
- **Grids** share 1px `border-line` borders; photos sit on a `Tile`, straight on the colour.
- **Use the tokens** (`surface-*`, `line`, `fg`, `fg-secondary`, `link`, `band`, `band-ink`, `band-soft`, `buy`,
  `status-*`), not raw hex or `white/10`-style colours.
- **Motion**: small, `motion-safe:` only. Never mirror a mascot; only the eyes move.
- **Rejected by the owner**: rows of label + bold + sentence, "Get it if / Skip it if", "Top 25%" badges,
  "isn't graded yet" lines, repeated shop links. The chip tier is the only badge. Six pros and cons at most.

### Page notes
- **Console page** (`components/console-v2`): specs are always eight boxes, four a row (two on a phone, tap
  to open); what goes in which box is `lib/consoles/spec-sheet.ts`, and every filled spec must stay reachable.
  Version cards list what differs (`lib/consoles/versions.ts`). `lib/images/photo-meta.ts` measures the photo at
  build time. Transparent PNG or WebP looks best; a scene keeps its own background.
  Photos saved on white have a cut-out copy in `public/cutouts`, listed by photo address in `lib/images/cutouts.json`.
- **Homepage** (`components/landing`, ordered by a study of 27 Dec 2026): people come by searching our name, so the first
  screen says what the site is and gives search, the Finder and the shelf. Then the Finder's first question, the guides
  (they send the most people to a shop), VS and the biggest brands. No newsletter there. Check the first screen at
  390 x 664 and 1440 x 780, a real phone's and laptop's. The glass shelf (`Shelf`, the owner's pick) swaps handhelds, world
  and the link to the matching list; making your own shelf is its last place on a computer and a button on a phone. The
  worlds are five pixel drawings (`data-scene`, `public/home`, `scripts/draw-home-scenes.py`; the owner's pick over flat
  colour). Every block has its own shape: earlier versions were "ugly" and "meh", so no rows of photo cards. What stands
  where is in `home-data.ts`: only big cut-out photos, never the small pixel pictures. It shows lighter copies of them
  (`scripts/shrink-home-photos.py`; run it again when the homepage's handhelds change).
- **Consoles** keeps its filter panel on the left on computers. **VS Mode** keeps the arcade split and the
  Fight animation with its checkbox. The **Finder** keeps Bit as host and its answer colours.
- Admin editors use `components/admin/shell/ui.tsx` and `AdminInput`; the console and brand editors autosave
  (about a second after a change) and only send changed fields. Reviews, News, Signals and Broadcast were
  removed from the admin in Dec 2026 (nothing public showed their data; the tables stay).

---

## Code conventions

### Supabase clients
- `lib/supabase/server.ts` — server-side (cookie-aware) — **forces a route dynamic**
- `lib/supabase/client.ts` — client-side auth. Exports both `createClient()` and the
  shared `supabase` instance (the former `singleton.ts`, now folded in)
- `lib/supabase/anon.ts` — anonymous public queries, SSG-safe
- `lib/supabase/admin.ts` — admin-privileged operations

---

## Data Architecture
- `Manufacturer` → many `Consoles` → many `Console_Variants` → `Emulation_Profiles`
- Server actions: `app/actions/` (consoles.ts, manufacturers.ts, search.ts, etc.)
- Supabase returns 1:1 relations as arrays — normalization helpers unwrap them (see `app/actions/consoles.ts`)
- Specs live on the **variant**, not the console. `device_category` (`emulation` | `pc_gaming` | `fpga` | `legacy`) separates Android/Chinese handhelds from OEM devices and PC handhelds.
- Structured platform fields on `console_variants`: `os_family` (enum), `os_version`, `soc_vendor` / `soc_name` / `soc_gen`, `gpu_vendor` / `gpu_name`, `cpu_arch` (enum), `vulkan_support`, `gpu_driver`, `benchmark_score`. Free-text `os` / `cpu_architecture` / `soc` / `gpu_model` are kept as display strings — **filter on the structured columns**, the free text has typos (`"Andorid 13"`).
- More structured columns replaced imported free text (Aug 2026): `cooling_type` + `cooling_fan_count` + `cooling_*` booleans, `speaker_count` / `speaker_config` / `speaker_placement`, `charge_port*`, `expansion_slot_count` / `expansion_card_type` / `expansion_speed_class`, `lens_material` / `lens_laminated`. The originals (`cooling_solution`, `audio_speakers`, `microsd_type`, `screen_lens`) survive as fallbacks and are dropped by `20260828170000_drop_legacy_input_columns.sql.pending`.
- `cpu_clusters` is a jsonb array — `[{count, core, clock_mhz, uarch_year}]`, fastest first. Rendered one line per cluster. Compare generation before clock: 2 GHz Gen 8 beats 3 GHz Gen 1.
- **A new variant column must be added to `ConsoleVariantSchema` in `lib/schemas/validation.ts`.** `safeParse` strips anything the schema does not name, so a column missing from it can never be written by the admin form — five columns were silently unwritable this way.
- `emulation_profiles` rows are created by a **DB trigger** when a variant is inserted. Data-modifying CTEs can't see the trigger's row (same snapshot) — write emulation data in a **separate statement**.
- Input details live on `variant_input_profile`, not on the variant. `has_rumble` is its own tri-state column (`true` / `false` / unknown) — it used to share the legacy `haptics` field with gyro, which conflated two unrelated features. **Never coerce unknown to false** on these: use `safeTriBoolean` in `lib/schemas/validation.ts`, because `safeBoolean` would flatten 259 unknown rows into "no".
- `console_variants.slug` addresses one configuration (155 of 517 filled). It is what variant-level Arena URLs and the configuration comparison pages are built from; a variant with no slug simply is not addressable.
- `console_links.approved` defaults to **false**. All 1,332 imported rows are unapproved and render nowhere. Anything that surfaces a link — the console page, `pickBuyTarget`, a future widget — must filter on it. Greenlighting happens at `/admin/revenue`.

## Rendering (keep compute low)
- Public pages are static/SSG with `revalidate = false` (on-demand only). There is no time-based ISR.
- Cacheability is decided by the Supabase client: `anon.ts` is SSG-safe; `server.ts` reads cookies and **forces the route dynamic**. Never import the server client into a public page.
- Only `/admin/*`, `/profile`, `/profile/add`, `/unsubscribe` should be dynamic (`ƒ`). Verify with the `pnpm build` route table.
- Pages that enumerate the catalogue at build time (`/arena/[[...versus]]`, `/consoles/[facet]/[value]`, `/consoles/[slug]/opengraph-image`, `/best/[slug]`) use `generateStaticParams` with `dynamicParams` left on, so anything outside the prebuilt set still renders on demand rather than 404ing.
- The OG card renderer runs through Satori, which has two rules worth remembering: a `div` with more than one child needs an explicit `display`, and it **cannot decode WebP** (the uploader writes WebP, so `OG_RENDERABLE` filters those URLs out). The drawing lives in `lib/og/console-card.tsx` on purpose — it is a pure function so it can be exercised without a database.
- Middleware (`proxy.ts`, Next 16's new name for `middleware.ts`) runs on Node and every call is billed as Fluid CPU, so it is scoped to `/admin`, `/profile`, `/login`, `/design` only. Never add public routes to it. The `/arena` reversed-pair 308 lives in `next.config.mjs` redirects (curated pairs, read from `lib/arena/indexable.ts`) and in the arena page (`permanentRedirect`, other pairs). Security headers + CSP are set in `next.config.mjs` `headers()` so they still apply everywhere.
- Admin saves refresh only the edited console's page, share card and curated VS pages, and nothing for drafts (`lib/revalidate-console.ts`). Lists, Best, filters, every VS page, search and the sitemap refresh via the admin **Refresh site** button, or on publish/unpublish/slug change. Admin links use `components/admin/shell/AdminLink` (prefetch off): each prefetch ran the proxy and a dynamic render.

## Bulk data import
- `scripts/import-consoles.ts` — JSON → consoles/variants/emulation (validates first, `--dry-run`, imports as **draft**).
- `scripts/xlsx-to-import-json.py` — the spreadsheet converter (this is the former `-v5`;
  v1–v4 were deleted, they read only ~30 of the 62 non-emulation columns and git has them).
  Usage: `python3 scripts/xlsx-to-import-json.py <source.xlsx> <out.json> [--category emulation|pc_gaming]`.
  Reads the emulation column mapping from the sheet's own headers/cell comments; sheet layouts
  differ between versions. Excel silently turns aspect ratios like `16:9` into times (`16:09:00`).

---

## Key Docs
`docs/README.md` is the index — start there. The set was consolidated 20 → 12 files on
2026-08-27; that file records what was removed and where its content went.

| File | Purpose |
|------|---------|
| `docs/SEPTEMBER_PLAYBOOK.md` | **The live plan.** Search data, weekly tasks, revenue blockers, verified data gaps |
| `docs/PENDING_FEATURES.md` | Prioritized feature backlog (now includes the Finder, accessibility and legal/mobile items) |
| `docs/DATA_MAPPING.md` | Spreadsheet → database column mapping, and the traps |
| `docs/ROUTES.md` | Route documentation with payloads |
| `docs/DESIGN.md` | The old "Swiss Industrial" spec. **Superseded** for public pages by the design system above and `/design`; still describes the admin style |
| `docs/BRAND.md` | Brand Guidelines v2.0.0 tokens — **not adopted**; the design system above wins where they differ |
| `DESIGNAUDIT.md` | Old UI inconsistency tracker against the Swiss system (historical) |
| `docs/CLAUDEAUDIT.md` | Product/code audit (March 2026) — historical snapshot |
| `lib/bestof/collections.ts` | "Best Of" buying guides — filter+rank functions over live data, drive `/best/*` |
| `lib/scoring/circuit-score.ts` | The Circuit Score: reach 30 / polish 40 / feel 30 (v2, Dec 2026), plus percentile banding |
| `lib/scoring/verdict.ts` | Spec-derived verdict, summary and tags. `noEmDash` is applied to everything it emits |
| `lib/arena/resolve.ts` | Arena URL grammar — `console~variant`, `-vs-`, and legacy-token fallback |
| `lib/arena/pairs.ts` | Which comparison pages get prebuilt, shared by the route and the sitemap |
| `lib/arena/indexable.ts` | The curated comparisons in the sitemap. Configuration pairs and pairs outside `pairs.ts` are noindex |
| `lib/config/facets.ts` | `/consoles/chip\|os\|vendor/[value]` facet pages |
| `lib/config/sheet-order.ts` | The variant editor's spreadsheet-order layout (37 steps over 112 keys) |

---

## Auth & Security
- **Player profiles** (`components/player`, `app/actions/players.ts`): anyone can make an account, so *signed in* never means
  *trusted*: check `profiles.role = 'admin'` for anything of ours. Players live in `players`, `player_handhelds` and
  `player_games`, never in `profiles`. `/profile` is drawn per visit; `/u/<name>` is static and refreshed when the player saves.
  Email and password with typed codes, no links in emails (`supabase/email-templates`).
- Middleware protects `/admin` (role check) and `/profile` (auth required)
- Admin writes protected at DB level via RLS policies
- Rate limiting: Upstash Redis on public forms and search (`lib/rate-limit.ts`). The proxy no longer rate-limits (Dec 2026: only the owner reaches it)
- Security headers + CSP are applied globally in `next.config.mjs` `headers()`

---

## Known Issues / Active TODOs
- 14 legacy input columns on `console_variants` (`dpad_mechanism`, `thumbstick_*`, `trigger_mechanism`, `gyro`, …) are superseded by `variant_input_profile` and read by nothing. The drop is staged in `supabase/migrations/*.sql.pending` — back up first, then rename to `.sql`. `haptics` was pulled out of that drop: it held 226 real rows and became `has_rumble`.
- **370 of 372 drafts lack an image**, which blocks publishing — only 2 drafts are currently publishable. This is the single biggest bottleneck; specs, buttons and emulation grades are already filled in. `/admin` counts the gaps and links into the filtered index (`?status=DRAFT&gap=NO_IMAGE`).
- 50 of 519 variants have an `amazon_asin`, and **41 of the 85 published consoles still have no buy path at all** (no ASIN, no approved vendor link; discontinued devices are excluded, as they need none). Amazon is not the main channel for these devices — see the playbook's channel table before assuming ASINs are the fix.
- **Nothing imported is publicly visible until approved.** 0 of 1,332 `console_links` rows are approved, so no console currently renders a "Reviews and retail" section. 24 of those rows sit on published consoles, which is the short list worth triaging first.
- `release_status` is flipped by hand from the `/admin` "Release date passed" panel, not automatically: public pages are `revalidate = false`, so a silent status change would not reach the site until a rebuild.
- The 1,332 imported `console_links` rows are **raw URLs and carry no affiliate tag** — only `lib/affiliate.ts` applies the tag (`config/affiliates.ts`). Rendering a `kind='vendor'` Amazon link directly earns nothing; route it through `getBuyUrl`.
- 10 published consoles have no description. `buildSummary` in `lib/scoring/verdict.ts` drafts a spec-derived one from the emulation matrix, but **opinionated copy must be human-written** — do not mass-generate device reviews.
- 362 of 517 variants have no `slug`, so their configurations cannot be addressed or compared individually. Some existing slugs are also terse (`8128`, `161t`) and would read better as `8gb-128gb` — worth fixing before those URLs are indexed.
- The `supabase/migrations/` folder is a **record, not a runner**: migrations are applied through the Supabase MCP, and some file names drift from the applied version numbers. `supabase_migrations.schema_migrations` is the source of truth for what is actually applied.
- `eslint-config-next` pinned at 14 (v16 needs an ESLint 9 flat-config migration).

---

## HARD RULES — NEVER CHANGE
- **Amazon Associates tag is `trc001-20`** (owner, 2026-12-01; it replaced `theretrocircu-20`). It lives only in `config/affiliates.ts`; never alter it without the owner. Build links via `lib/affiliate.ts`.
- **`images.unoptimized: true` in `next.config.mjs`** — intentional, do not remove
- **80+ redirect entries in `next.config.mjs`** — never delete any existing redirect
- **Always back up Supabase before any database migration**
- **Public pages must use `fetchPublicManufacturers()`**, not `fetchManufacturers()` — the latter includes brands whose consoles are all drafts and would render empty brand pages. Admin correctly uses the unfiltered version.
