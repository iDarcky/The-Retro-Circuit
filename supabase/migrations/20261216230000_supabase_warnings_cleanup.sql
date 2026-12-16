-- Supabase warnings clean-up (16 Dec 2026). APPLIED live 2026-12-16 22:45 UTC via the Supabase MCP.
-- Backup: every object touched is recreated exactly by the ROLLBACK block at the bottom.
-- No table data is changed or deleted.

begin;

-- 1. Site images: only admins may upload, change or delete (was: any signed-in account)
drop policy "Admin Upload Images" on storage.objects;
drop policy "Admin Update Images" on storage.objects;
drop policy "Admin Delete Images" on storage.objects;

create policy "Admin Upload Images" on storage.objects for insert to authenticated
  with check (bucket_id = 'hardware-images'
    and (select auth.uid()) in (select id from public.profiles where role = 'admin'));
create policy "Admin Update Images" on storage.objects for update to authenticated
  using (bucket_id = 'hardware-images'
    and (select auth.uid()) in (select id from public.profiles where role = 'admin'));
create policy "Admin Delete Images" on storage.objects for delete to authenticated
  using (bucket_id = 'hardware-images'
    and (select auth.uid()) in (select id from public.profiles where role = 'admin'));

-- 2. Remove the duplicate "admin can edit consoles" rule ("Admin Write Consoles" stays, identical)
drop policy "Enable write access for admins" on public.consoles;

-- 3. Remove the duplicate index (the primary key on variant_id stays)
drop index public.variant_input_profile_variant_id_key;

-- 4. Old page_views table: stop public writes (nothing writes to it since 1 Dec; table and rows stay)
drop policy "page_views_insert_public" on public.page_views;

commit;

-- ROLLBACK (only if something breaks):
-- begin;
-- drop policy "Admin Upload Images" on storage.objects;
-- drop policy "Admin Update Images" on storage.objects;
-- drop policy "Admin Delete Images" on storage.objects;
-- create policy "Admin Upload Images" on storage.objects for insert to authenticated with check (bucket_id = 'hardware-images');
-- create policy "Admin Update Images" on storage.objects for update to authenticated using (bucket_id = 'hardware-images');
-- create policy "Admin Delete Images" on storage.objects for delete to authenticated using (bucket_id = 'hardware-images');
-- create policy "Enable write access for admins" on public.consoles for all to authenticated
--   using ((select auth.uid()) in (select id from profiles where role = 'admin'))
--   with check ((select auth.uid()) in (select id from profiles where role = 'admin'));
-- create unique index variant_input_profile_variant_id_key on public.variant_input_profile using btree (variant_id);
-- create policy "page_views_insert_public" on public.page_views for insert to anon, authenticated with check (true);
-- commit;
