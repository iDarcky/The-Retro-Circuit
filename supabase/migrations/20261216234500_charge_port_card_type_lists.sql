-- Applied live 2026-12-16 23:05 UTC (backup taken first).
-- Charge ports and card slots become pick-several lists (owner, 2026-12-17), so a device
-- with USB-C and a DC barrel, or microSD and a mini SSD, ticks both instead of needing a
-- combined option. Replaces the combined values added in 20261216230000 (none were used).
-- Back up first: backup.console_variants_ports_20261217.
create table if not exists backup.console_variants_ports_20261217 as
  select id, charge_port, expansion_card_type from public.console_variants;

alter table public.console_variants drop constraint if exists console_variants_charge_port_check;
alter table public.console_variants drop constraint if exists console_variants_expansion_card_type_check;

alter table public.console_variants
  alter column charge_port type text[] using case when charge_port is null then null else array[charge_port] end,
  alter column expansion_card_type type text[] using case when expansion_card_type is null then null else array[expansion_card_type] end;

alter table public.console_variants add constraint console_variants_charge_port_check
  check (charge_port is null or charge_port <@ array['usb_c', 'barrel_dc', 'micro_usb', 'mini_usb', 'proprietary', 'none']::text[]);
alter table public.console_variants add constraint console_variants_expansion_card_type_check
  check (expansion_card_type is null or expansion_card_type <@ array['microsd', 'sd', 'mini_ssd', 'm2_2230', 'm2_2242', 'cfexpress', 'memory_stick', 'external_ssd', 'proprietary']::text[]);
