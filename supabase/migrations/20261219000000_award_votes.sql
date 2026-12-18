-- Awards page: "Do you agree?" votes, one per award per browser (owner's pick, 19 Dec 2026).
-- No login: the browser keeps a random voter id. Nobody reads the rows directly; two functions
-- do the work: vote_award (cast or change a vote, returns that award's counts) and
-- award_vote_counts (every award's counts for an edition). Output columns are named so they
-- can't clash with the table's own columns inside plpgsql.

create table if not exists public.award_votes (
    edition smallint not null,
    award_id text not null check (award_id ~ '^[a-z0-9-]{1,48}$'),
    voter uuid not null,
    agree boolean not null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    primary key (edition, award_id, voter)
);

alter table public.award_votes enable row level security;
-- No policies: anon and authenticated can't read or write rows directly.

create or replace function public.vote_award(p_edition smallint, p_award text, p_voter uuid, p_agree boolean)
returns table (award text, yes bigint, votes bigint)
language plpgsql
security definer
set search_path = ''
as $$
begin
    if p_edition < 2026 or p_edition > 2100 then
        raise exception 'bad edition';
    end if;
    insert into public.award_votes as v (edition, award_id, voter, agree)
    values (p_edition, p_award, p_voter, p_agree)
    on conflict (edition, award_id, voter)
    do update set agree = excluded.agree, updated_at = now();
    return query
        select p_award, count(*) filter (where v.agree), count(*)
        from public.award_votes v
        where v.edition = p_edition and v.award_id = p_award;
end;
$$;

create or replace function public.award_vote_counts(p_edition smallint)
returns table (award text, yes bigint, votes bigint)
language sql
stable
security definer
set search_path = ''
as $$
    select v.award_id, count(*) filter (where v.agree), count(*)
    from public.award_votes v
    where v.edition = p_edition
    group by v.award_id;
$$;

revoke all on function public.vote_award(smallint, text, uuid, boolean) from public;
revoke all on function public.award_vote_counts(smallint) from public;
grant execute on function public.vote_award(smallint, text, uuid, boolean) to anon, authenticated;
grant execute on function public.award_vote_counts(smallint) to anon, authenticated;
