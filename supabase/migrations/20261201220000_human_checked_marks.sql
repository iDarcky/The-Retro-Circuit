-- Applied 2026-12-01 through the Supabase MCP as human_checked_marks.
-- Backup first: backup.consoles_20261201, backup.manufacturer_20261201.
alter table public.consoles
  add column if not exists checked_at timestamptz,
  add column if not exists checked_by uuid references auth.users(id) on delete set null;
alter table public.manufacturer
  add column if not exists checked_at timestamptz,
  add column if not exists checked_by uuid references auth.users(id) on delete set null;
