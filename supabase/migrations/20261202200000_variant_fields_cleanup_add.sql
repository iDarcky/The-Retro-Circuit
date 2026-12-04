-- Applied 2026-12-02 through the Supabase MCP (variant_fields_cleanup_add).
alter table public.console_variants add column if not exists has_fingerprint boolean;
alter table public.console_variants add column if not exists depth_max_mm numeric;
comment on column public.console_variants.has_fingerprint is 'Fingerprint reader. Replaces the free-text biometrics column.';
comment on column public.console_variants.depth_max_mm is 'Thickest point, including grips, sticks and buttons. depth_mm is the body.';
alter table public.console_variants alter column storage_mb type numeric using storage_mb::numeric;
comment on column public.console_variants.storage_mb is 'Built-in storage in MB. Fractions allowed so KB-sized storage on old devices fits.';
