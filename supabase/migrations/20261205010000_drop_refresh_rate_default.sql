-- Applied 2026-12-05. Unknown refresh rate stays empty instead of 60.
alter table public.console_variants alter column refresh_rate_hz drop default;
