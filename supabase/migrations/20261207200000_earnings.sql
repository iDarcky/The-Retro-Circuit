-- Monthly affiliate earnings, typed in by hand on /admin/insights (owner, 2026-12-07).
-- Amazon and AliExpress don't share their numbers with us, so the owner copies the month's
-- total from each dashboard. Admin-only: nothing public reads or writes it.
create table if not exists public.earnings (
    month date not null check (extract(day from month) = 1),
    shop text not null check (shop in ('amazon', 'aliexpress')),
    amount_usd numeric(10,2) not null check (amount_usd >= 0),
    updated_at timestamptz not null default now(),
    primary key (month, shop)
);
alter table public.earnings enable row level security;
create policy "Admins manage earnings" on public.earnings for all to authenticated
    using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
    with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));
revoke all on public.earnings from anon;
