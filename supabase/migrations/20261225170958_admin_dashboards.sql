-- Admin dashboards (2026-12-25). New tables and functions only: nothing that exists is changed.
--
-- traffic_pages / traffic_days: our own copy of GoatCounter's numbers, one row per page per day
-- and one per day. The admin reads these instead of asking GoatCounter on every page load (its
-- API allows 4 calls a second and sometimes answers 404 or 429, which used to blank the page).
-- Filled by lib/admin/traffic-sync.ts, which picks up where it stopped (traffic_sync.done_through).
-- google_reports: one row per Search Console report. The Google tab shows the newest one.
-- Only the service role reads or writes any of these: RLS is on and there are no policies.

-- A copy of site_events first, as every migration here starts with a backup.
create table if not exists backup.site_events_20261225 as table public.site_events;
alter table backup.site_events_20261225 enable row level security;

create table if not exists public.traffic_pages (
    day date not null,
    path text not null check (char_length(path) between 1 and 400),
    title text,
    visitors integer not null default 0 check (visitors >= 0),
    primary key (day, path)
);
create index if not exists traffic_pages_path_idx on public.traffic_pages (path);

create table if not exists public.traffic_days (
    day date primary key,
    -- Every page's visitors added up, Romania (the owner) taken out in proportion.
    visits integer not null default 0 check (visits >= 0),
    -- The share taken out, as a count, so the number can be explained.
    own integer not null default 0 check (own >= 0),
    -- [["Google", 12], ...], most first.
    refs jsonb not null default '[]'::jsonb,
    synced_at timestamptz not null default now()
);

create table if not exists public.traffic_sync (
    id smallint primary key default 1 check (id = 1),
    -- The last day that is complete and will not be read again.
    done_through date,
    -- Set while a sync runs, so two open tabs don't both do it.
    started_at timestamptz,
    finished_at timestamptz,
    error text
);
insert into public.traffic_sync (id) values (1) on conflict (id) do nothing;

create table if not exists public.google_reports (
    id bigint generated always as identity primary key,
    from_day date not null,
    to_day date not null,
    made_on date not null default current_date,
    data jsonb not null,
    created_at timestamptz not null default now()
);

alter table public.traffic_pages enable row level security;
alter table public.traffic_days enable row level security;
alter table public.traffic_sync enable row level security;
alter table public.google_reports enable row level security;
revoke all on public.traffic_pages, public.traffic_days, public.traffic_sync, public.google_reports from anon, authenticated;
grant select, insert, update, delete on public.traffic_pages, public.traffic_days, public.traffic_sync, public.google_reports to service_role;

-- Every page with its all-time total and its days since p_since: one answer, no row limit.
create or replace function public.admin_traffic_pages(p_since date)
returns jsonb language sql stable set search_path = '' as $$
    select coalesce(jsonb_agg(jsonb_build_object('path', p.path, 'title', p.title, 'total', p.total, 'days', p.days)), '[]'::jsonb)
    from (
        select t.path, max(t.title) as title, sum(t.visitors) as total,
               coalesce(jsonb_object_agg(t.day, t.visitors) filter (where t.day >= p_since), '{}'::jsonb) as days
        from public.traffic_pages t
        where t.visitors > 0
        group by t.path
    ) p
$$;

-- The `visit` events (one per browser per day) added up per UTC day: how many, how many had been
-- here before, on what device, at what weekday and hour (Bucharest time), and the first page.
create or replace function public.admin_visits(p_since date)
returns jsonb language sql stable set search_path = '' as $$
    with v as (
        select (e.created_at at time zone 'UTC')::date as day,
               e.props ->> 'returning' = 'true' as back,
               case when jsonb_typeof(e.props -> 'days') = 'number' then (e.props ->> 'days')::numeric end as gap,
               coalesce(e.device, 'unknown') as device,
               to_char(e.created_at at time zone 'Europe/Bucharest', 'ID-HH24') as slot,
               coalesce(e.path, '/') as path
        from public.site_events e
        where e.name = 'visit' and e.created_at >= p_since
    ),
    slots as (select day, jsonb_object_agg(slot, n) as slots from (select day, slot, count(*) as n from v group by 1, 2) s group by day),
    devs as (select day, jsonb_object_agg(device, n) as devices from (select day, device, count(*) as n from v group by 1, 2) s group by day),
    land as (select day, jsonb_object_agg(path, n) as landing from (select day, path, count(*) as n from v group by 1, 2) s group by day)
    select coalesce(jsonb_agg(jsonb_build_object(
        'day', t.day, 'people', t.people, 'back', t.back, 'week', t.week,
        'slots', slots.slots, 'devices', devs.devices, 'landing', land.landing) order by t.day), '[]'::jsonb)
    from (
        select day, count(*) as people, count(*) filter (where back) as back, count(*) filter (where back and gap <= 7) as week
        from v group by day
    ) t
    join slots using (day) join devs using (day) join land using (day)
$$;

-- Article and awards reading, one row per page per day. A reading is one opened page (props.v): its deepest
-- point and longest time win, because a phone sends "leave" each time the tab is hidden.
create or replace function public.admin_reading(p_since date)
returns jsonb language sql stable set search_path = '' as $$
    with r as (
        select left(e.props ->> 'v', 24) as v,
               min(e.path) as path,
               min((e.created_at at time zone 'UTC')::date) as day,
               max(case when jsonb_typeof(e.props -> 'depth') = 'number' then least(100, greatest(0, (e.props ->> 'depth')::numeric)) else 0 end) as depth,
               max(case when jsonb_typeof(e.props -> 'secs') = 'number' then least(3600, greatest(0, (e.props ->> 'secs')::numeric)) else 0 end) as secs,
               bool_or(e.props ->> 'next' = 'shop') as shop,
               (array_agg(e.props ->> 'next' order by e.id desc) filter (where e.props ->> 'step' = 'leave'))[1] as next
        from public.site_events e
        where e.name = 'read' and e.created_at >= p_since and e.props ->> 'v' is not null
        group by 1
        union all
        -- The awards page has its own counting (`awards` events, one tab = one visit). A `leave` sent while
        -- going on to another page here carries that page's address, so the path comes from the other rows.
        select 'awards-' || coalesce(e.tab, e.id::text), min(e.path) filter (where e.path like '/awards/%'), min((e.created_at at time zone 'UTC')::date),
               max(case when jsonb_typeof(e.props -> 'of') = 'number' and jsonb_typeof(coalesce(e.props -> 'furthest', e.props -> 'n')) = 'number'
                   then least(100, greatest(0, coalesce(e.props ->> 'furthest', e.props ->> 'n')::numeric / nullif((e.props ->> 'of')::numeric, 0) * 100)) else 0 end),
               max(case when jsonb_typeof(e.props -> 'secs') = 'number' then least(3600, greatest(0, (e.props ->> 'secs')::numeric)) else 0 end),
               false, null
        from public.site_events e
        where e.name = 'awards' and e.created_at >= p_since
        group by 1
        having bool_or(e.path like '/awards/%')
    )
    select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb)
    from (
        select day, path, count(*) as opens,
               count(*) filter (where depth >= 50) as half,
               count(*) filter (where depth >= 95) as done,
               sum(secs) as secs, count(*) filter (where secs > 0) as timed,
               jsonb_build_array(
                   count(*), count(*) filter (where depth >= 10), count(*) filter (where depth >= 20), count(*) filter (where depth >= 30),
                   count(*) filter (where depth >= 40), count(*) filter (where depth >= 50), count(*) filter (where depth >= 60),
                   count(*) filter (where depth >= 70), count(*) filter (where depth >= 80), count(*) filter (where depth >= 90),
                   count(*) filter (where depth >= 95)) as curve,
               count(*) filter (where shop) as to_shop,
               count(*) filter (where not coalesce(shop, false) and next = 'console') as to_console,
               count(*) filter (where not coalesce(shop, false) and next = 'article') as to_article,
               count(*) filter (where not coalesce(shop, false) and next = 'page') as to_page
        from r group by day, path
    ) x
$$;

revoke all on function public.admin_traffic_pages(date), public.admin_visits(date), public.admin_reading(date) from public, anon, authenticated;
grant execute on function public.admin_traffic_pages(date), public.admin_visits(date), public.admin_reading(date) to service_role;

-- The Search Console report of 17 December 2026 (17 November to 14 December).
insert into public.google_reports (from_day, to_day, made_on, data)
select '2026-11-17', '2026-12-14', '2026-12-17', $json${
  "clicks": 365, "shown": 46404, "position": 10.7, "clicksBefore": 80, "beforeLabel": "October had 80",
  "inGoogle": 177, "checked": 237, "inGoogleBefore": 78, "inGoogleBeforeOn": "2026-11-05",
  "months": [["September", 82], ["October", 80], ["November", 200], ["December, up to the 17th", 241]],
  "pages": [
    {"path": "/consoles/retroid-pocket-6", "shown": 8964, "rate": 0.57, "position": 9.9},
    {"path": "/consoles/retroid-pocket-nova", "shown": 4705, "rate": 0.32, "position": 9.2},
    {"path": "/consoles/ayaneo-pocket-micro-2", "shown": 3595, "rate": 0.89, "position": 8.6},
    {"path": "/consoles/trimui-brick-pro", "shown": 2161, "rate": 1.06, "position": 7.5},
    {"path": "/consoles/retroid-pocket-5", "shown": 1423, "rate": 0.07, "position": 10.0},
    {"path": "/best/best-clamshell-handhelds", "shown": 1383, "rate": 1.81, "position": 8.5}
  ],
  "index": [["In Google", 177], ["Google hasn’t found it yet", 23], ["Read, but left out", 14], ["Found, not read yet", 8], ["Blocked, moved or missing", 15]],
  "missing": {
    "unknown": ["anbernic-rg-34xxsp", "anbernic-rg-477v", "asus-rog-ally", "ayaneo-pocket-air-mini", "ayaneo-pocket-s2-pro", "ayaneo-pocket-vert", "ayn-thor", "data-frog-sf2000", "miyoo-flip", "miyoo-mini", "retroid-pocket-1", "retroid-pocket-2", "retroid-pocket-flip-2", "retroid-pocket-g2", "retroid-pocket-mini", "trimui-smart-pro", "valve-steam-deck"],
    "thin": ["analogue-pocket", "anbernic-rg-28xx", "ayn-odin-3", "ayn-odin-lite", "mangmi-air-x", "retroid-pocket-2-plus", "retroid-pocket-3", "retroid-pocket-classic"],
    "waiting": ["ayn-odin-2-portal", "konkr-pocket-advance", "konkr-pocket-fit", "miyoo-mini-plus", "retroid-pocket-2s", "retroid-pocket-flip"]
  },
  "versus": {"pairs": [["Ayaneo Pocket DS vs Ayn Thor", 135], ["Trimui Smart Pro vs Smart Pro S", 105], ["Anbernic RG DDS vs Ayn Thor", 71]], "searches": 204, "shown": 2368, "clicks": 18}
}$json$::jsonb
where not exists (select 1 from public.google_reports where made_on = '2026-12-17');
