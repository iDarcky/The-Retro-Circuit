-- Applied live 2026-12-17. Adds "capacitive" to the button/stick tech list (owner: the
-- OneXFly Apex has capacitive sticks). Only adds a value; no rows change.
alter type public.rc_button_tech add value if not exists 'capacitive';
