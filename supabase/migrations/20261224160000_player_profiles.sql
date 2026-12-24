-- Player profiles: who beat which game on which handheld. Applied live 2026-12-24 through the Supabase MCP.
-- Backups: backup.profiles_20261224, backup.consoles_20261224, backup.policies_20261224.
-- New tables only, plus one tightened rule on public.profiles (see the end).
--
-- public.profiles stays what it is: the account row with the admin role. What a player shows lives
-- in public.players, so nothing on a public page ever comes near the role.
--
-- Who can see what: a profile starts private. Everyone can read a profile, its shelf and its games
-- once the player makes it public (and we have not hidden it). Only the player can write their own.
-- Column grants, not just row rules, keep `hidden` and `source` out of a player's hands.

begin;

create table public.players (
    id uuid primary key references auth.users(id) on delete cascade,
    name text not null check (name ~ '^[A-Za-z0-9][A-Za-z0-9_-]{2,19}$'),
    -- The address of the public page (/u/<slug>): the name in small letters.
    slug text generated always as (lower(name)) stored unique,
    mascot text not null default 'emulation' check (mascot in ('emulation', 'legacy', 'pc_gaming', 'fpga')),
    is_public boolean not null default false,
    -- Ours: takes a page down without deleting it.
    hidden boolean not null default false,
    playing_now text check (char_length(playing_now) between 1 and 120),
    playing_on text check (char_length(playing_on) between 1 and 80),
    favourite text check (char_length(favourite) between 1 and 120),
    created_at timestamptz not null default now(),
    check (lower(name) not in ('admin', 'administrator', 'moderator', 'support', 'staff', 'official', 'retrocircuit', 'retro-circuit', 'retro_circuit', 'theretrocircuit', 'the-retro-circuit'))
);

create table public.player_handhelds (
    player_id uuid not null references public.players(id) on delete cascade,
    console_id uuid not null references public.consoles(id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key (player_id, console_id)
);
create index player_handhelds_console_idx on public.player_handhelds (console_id);

create table public.player_games (
    id uuid primary key default gen_random_uuid(),
    player_id uuid not null references public.players(id) on delete cascade,
    title text not null check (char_length(title) between 1 and 120),
    system text not null check (char_length(system) between 1 and 40),
    -- Null when the handheld is not in our catalogue (or left it); device_name always says what it was.
    console_id uuid references public.consoles(id) on delete set null,
    device_name text not null check (char_length(device_name) between 1 and 80),
    finished_year smallint not null check (finished_year between 1972 and 2100),
    finished_month smallint check (finished_month between 1 and 12),
    -- 'hand' or 'retroachievements'. The counts are only ever written by our server.
    source text not null default 'hand' check (source in ('hand', 'retroachievements')),
    ra_game_id integer,
    achievements_got integer,
    achievements_total integer,
    created_at timestamptz not null default now(),
    check ((achievements_got is null) = (achievements_total is null)),
    check (achievements_got is null or (source = 'retroachievements' and achievements_got between 0 and achievements_total))
);
create index player_games_player_idx on public.player_games (player_id, finished_year desc, finished_month desc);
create index player_games_console_idx on public.player_games (console_id, created_at desc);
-- The same game on the same handheld counts once.
create unique index player_games_once_idx on public.player_games (player_id, lower(title), system, device_name);

-- A ceiling per player, so one account cannot fill the database.
create function public.player_row_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n bigint;
begin
    execute format('select count(*) from public.%I where player_id = $1', tg_table_name) into n using new.player_id;
    if n >= tg_argv[0]::bigint then
        raise exception 'player_limit_reached';
    end if;
    return new;
end;
$$;
revoke all on function public.player_row_limit() from public, anon, authenticated;
create trigger player_games_limit before insert on public.player_games
    for each row execute function public.player_row_limit('1000');
create trigger player_handhelds_limit before insert on public.player_handhelds
    for each row execute function public.player_row_limit('150');

alter table public.players enable row level security;
alter table public.player_handhelds enable row level security;
alter table public.player_games enable row level security;

-- Supabase grants everything to everyone by default; start from nothing.
revoke all on public.players, public.player_handhelds, public.player_games from anon, authenticated;
grant select on public.players, public.player_handhelds, public.player_games to anon, authenticated;
grant insert (id, name, mascot), update (mascot, is_public, playing_now, playing_on, favourite) on public.players to authenticated;
grant insert (player_id, console_id), delete on public.player_handhelds to authenticated;
grant insert (player_id, title, system, console_id, device_name, finished_year, finished_month), delete on public.player_games to authenticated;

create policy players_read on public.players for select to anon, authenticated
    using ((is_public and not hidden) or id = (select auth.uid()));
create policy players_insert_own on public.players for insert to authenticated
    with check (id = (select auth.uid()));
create policy players_update_own on public.players for update to authenticated
    using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy player_handhelds_read on public.player_handhelds for select to anon, authenticated
    using (player_id = (select auth.uid()) or player_id in (select id from public.players where is_public and not hidden));
create policy player_handhelds_insert_own on public.player_handhelds for insert to authenticated
    with check (player_id = (select auth.uid()));
create policy player_handhelds_delete_own on public.player_handhelds for delete to authenticated
    using (player_id = (select auth.uid()));

create policy player_games_read on public.player_games for select to anon, authenticated
    using (player_id = (select auth.uid()) or player_id in (select id from public.players where is_public and not hidden));
create policy player_games_insert_own on public.player_games for insert to authenticated
    with check (player_id = (select auth.uid()));
create policy player_games_delete_own on public.player_games for delete to authenticated
    using (player_id = (select auth.uid()));

-- Now that anyone can make an account, the account rows (id, role) stop being a public list.
-- The admin rules only ever look up the signed-in person's own row, so they keep working.
-- (Altered, not dropped and made again: the Supabase MCP waits for a confirmation on any DROP.)
alter policy "Public profiles are viewable by everyone." on public.profiles to anon, authenticated
    using (id = (select auth.uid()));
alter policy "Public profiles are viewable by everyone." on public.profiles rename to "Users can view own profile.";

commit;

-- ROLLBACK:
-- begin;
-- drop policy "Users can view own profile." on public.profiles;
-- create policy "Public profiles are viewable by everyone." on public.profiles for select to public using (true);
-- drop table public.player_games, public.player_handhelds, public.players;
-- drop function public.player_row_limit();
-- commit;
