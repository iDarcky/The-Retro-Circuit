-- Chip tier list (Dec 2026). One row per chip; each configuration links to its chip.
-- soc_name stays as the display text; chip_id adds the tier and scores.
create table if not exists public.chips (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  maker text,
  -- S..F = power tier, NR = not ranked (original hardware, FPGA), null = not rated yet
  tier text check (tier in ('S','A','B','C','D','E','F','NR')),
  cpu_score integer,          -- Geekbench 6 multi-core
  gpu_score integer,          -- 3DMark Wild Life Extreme
  tier_basis text check (tier_basis in ('benchmark','estimated','original','fpga')),
  note text,
  source_url text,
  aliases text[] not null default '{}',  -- typed names that mean this chip
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.chips enable row level security;
create policy chips_public_read on public.chips for select to anon, authenticated using (true);
create policy chips_admin_write on public.chips for all to authenticated
  using ((select auth.uid()) in (select id from public.profiles where role = 'admin'))
  with check ((select auth.uid()) in (select id from public.profiles where role = 'admin'));

alter table public.console_variants add column if not exists chip_id uuid references public.chips(id) on delete set null;
create index if not exists console_variants_chip_id_idx on public.console_variants(chip_id);

-- Seed rows: see chips_seed in the PR (applied separately), then link by name or alias:
-- update public.console_variants v set chip_id = c.id from public.chips c
--   where v.chip_id is null and v.soc_name = any(c.aliases);
