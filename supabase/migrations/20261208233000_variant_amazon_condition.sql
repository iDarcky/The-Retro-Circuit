-- Applied live 2026-12-08 through the Supabase MCP. Backup: backup.console_variants_20261208.
-- What a variant's Amazon ASIN sells (owner, 2026-12-08): a new unit, Amazon Renewed, or used.
-- Renewed/used listings show as "Amazon (renewed)" / "Amazon (used)" and let discontinued
-- consoles carry a hand-picked buy link.
alter table public.console_variants add column if not exists amazon_condition text not null default 'new';
alter table public.console_variants add constraint console_variants_amazon_condition_check check (amazon_condition in ('new', 'renewed', 'used'));
-- Nintendo DSi: Amazon Renewed listing.
update public.console_variants set amazon_condition = 'renewed' where amazon_asin = 'B07RKFNZ8V';
