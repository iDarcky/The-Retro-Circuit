-- Stars and replays for player profiles (owner's yes, 27 Dec 2026).
-- A game can carry one to five stars, and the same game can be logged again when it was finished
-- again. Only an exact repeat (same game, handheld and month) still counts once.

begin;

create table backup.player_games_20261227 as select * from public.player_games;
alter table backup.player_games_20261227 enable row level security;

alter table public.player_games add column rating smallint check (rating between 1 and 5);

create unique index player_games_once_a_month_idx on public.player_games
    (player_id, lower(title), system, device_name, finished_year, coalesce(finished_month, 0));

-- Stars are the only thing about a game that can change afterwards.
grant insert (rating), update (rating) on public.player_games to authenticated;
create policy player_games_update_own on public.player_games for update to authenticated
    using (player_id = (select auth.uid())) with check (player_id = (select auth.uid()));

drop index public.player_games_once_idx;

commit;

-- ROLLBACK (fails while a replay is logged):
-- begin;
-- create unique index player_games_once_idx on public.player_games (player_id, lower(title), system, device_name);
-- drop index public.player_games_once_a_month_idx;
-- drop policy player_games_update_own on public.player_games;
-- revoke update (rating) on public.player_games from authenticated;
-- alter table public.player_games drop column rating;
-- commit;
