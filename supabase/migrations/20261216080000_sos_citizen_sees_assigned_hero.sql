-- APPLIED LIVE Dec 16, 2026. Found in the in-house test: the civilian could not
-- read their assigned SUPERHERO's profile, so the tracker never showed the Hero
-- or the "Authorize & dispatch Hero" payment button. Citizens may read exactly
-- the Hero (and that Hero's name row) assigned to one of their own missions.

create or replace function private.sos_hero_assigned_to_my_mission(p_hero_id uuid)
returns boolean
language sql stable security definer
set search_path to 'pg_catalog', 'public'
as $$
  select exists(
    select 1 from public.sos_missions m
    join public.sos_users cu on cu.id = m.citizen_id
    where m.hero_id = p_hero_id
      and cu.auth_id = (select auth.uid())
      and m.status in ('assigned','en_route','on_site','working','completed')
  );
$$;

create or replace function private.sos_user_is_my_assigned_hero(p_user_id uuid)
returns boolean
language sql stable security definer
set search_path to 'pg_catalog', 'public'
as $$
  select exists(
    select 1 from public.sos_missions m
    join public.sos_users cu on cu.id = m.citizen_id
    join public.sos_heroes h on h.id = m.hero_id
    where h.user_id = p_user_id
      and cu.auth_id = (select auth.uid())
      and m.status in ('assigned','en_route','on_site','working','completed')
  );
$$;

grant execute on function private.sos_hero_assigned_to_my_mission(uuid) to authenticated;
grant execute on function private.sos_user_is_my_assigned_hero(uuid) to authenticated;

drop policy if exists "SOS citizens read their assigned hero" on public.sos_heroes;
create policy "SOS citizens read their assigned hero" on public.sos_heroes
  for select to authenticated
  using (private.sos_hero_assigned_to_my_mission(id));

drop policy if exists "SOS citizens read their assigned hero name" on public.sos_users;
create policy "SOS citizens read their assigned hero name" on public.sos_users
  for select to authenticated
  using (private.sos_user_is_my_assigned_hero(id));
