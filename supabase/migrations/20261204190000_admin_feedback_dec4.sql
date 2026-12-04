-- Admin feedback, 2026-12-04. Additive only.
alter table public.console_variants add column if not exists color_tags text[];
comment on column public.console_variants.color_tags is 'Colour families (Black, White, Purple...) for filtering. available_colors keeps the maker''s names.';
alter table public.console_variants add column if not exists second_screen_lens_laminated boolean;
alter type public.rc_trigger_type add value if not exists 'none' before 'digital';
-- Per-core clocks are gone from the editor: fill the chip's top clock from the fastest
-- core row where it is empty, then clear the per-row clocks.
update public.console_variants v set cpu_clock_max_mhz = x.m
from (select id, max((e->>'clock_mhz')::numeric) m from public.console_variants, jsonb_array_elements(cpu_clusters) e
      where e->>'clock_mhz' is not null group by id) x
where v.id = x.id and v.cpu_clock_max_mhz is null;
update public.console_variants set cpu_clusters = (
  select jsonb_agg(e || '{"clock_mhz": null}'::jsonb order by o) from jsonb_array_elements(cpu_clusters) with ordinality t(e, o))
where jsonb_array_length(coalesce(cpu_clusters, '[]')) > 0;
-- Also applied 2026-12-04 (data):
--   color_tags filled from available_colors by keyword (491 rows; 4 vague ones left empty).
--   second_screen_lens normalised to the lens values (tempered_glass, plastic).
--   Steam Deck's default configuration set to LCD + 256 (the OLED one moves to Steam Deck OLED).
