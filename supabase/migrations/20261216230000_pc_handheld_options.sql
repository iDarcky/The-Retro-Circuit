-- PC handheld options (2026-12-16).
-- Applied live 2026-12-16 (only widens the allowed values; no rows changed).
-- 1. The admin already offered m2_2230, m2_2242, external_ssd and microsd_plus_m2 as card types,
--    but this check only allowed five values, so saving any of those failed. Allow them, plus
--    microsd_plus_mini_ssd (microSD and a mini SSD card slot, e.g. OneXFly Apex).
-- 2. charge_port gets usb_c_plus_barrel for devices that charge over USB-C or a DC barrel plug.
alter table public.console_variants drop constraint if exists console_variants_expansion_card_type_check;
alter table public.console_variants add constraint console_variants_expansion_card_type_check
  check (expansion_card_type is null or expansion_card_type = any (array[
    'microsd', 'sd', 'memory_stick', 'cfexpress', 'm2_2230', 'm2_2242', 'external_ssd',
    'microsd_plus_m2', 'microsd_plus_mini_ssd', 'proprietary']));
alter table public.console_variants drop constraint if exists console_variants_charge_port_check;
alter table public.console_variants add constraint console_variants_charge_port_check
  check (charge_port is null or charge_port = any (array[
    'usb_c', 'usb_c_plus_barrel', 'micro_usb', 'mini_usb', 'barrel_dc', 'proprietary', 'none']));
