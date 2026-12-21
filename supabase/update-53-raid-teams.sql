-- Update 53: Raids ohne wöchentliche Anmeldung. Jedes Mitglied trägt einmal ein, was es spielen kann: erster Eintrag in
-- raid_rollen.eintraege = Main-Rolle, weitere = Alternativen. Neue Rolle „support“.
-- Teams (raid_teams): Raid-Planer speichern Aufstellungen für 10er- oder 5er-Gruppen; leere Plätze (u = null) spielt eine AI.
-- plaetze: [{"r":"tank|heal|support|dps","u":"<user-id>"|null,"p":"<Martial Path>"}, …], höchstens 10.
-- Die alten Tabellen raids/raid_anmeldungen bleiben unverändert stehen, die Website nutzt sie nicht mehr.
begin;

alter table public.raid_rollen drop constraint if exists raid_rollen_rollen_check;
alter table public.raid_rollen add constraint raid_rollen_rollen_check
  check (rollen <@ array['tank','heal','support','dps']::text[]);

create table if not exists public.raid_teams (
  id           bigint generated always as identity primary key,
  name         text not null check (char_length(btrim(name)) between 1 and 60),
  groesse      int not null default 10 check (groesse in (5, 10)),
  plaetze      jsonb not null default '[]' check (jsonb_typeof(plaetze) = 'array' and jsonb_array_length(plaetze) between 1 and 10),
  notiz        text not null default '' check (char_length(notiz) <= 500),
  sort         int not null default 0,
  user_id      uuid default auth.uid() references auth.users on delete set null,
  geaendert_am timestamptz not null default now()
);

create or replace function public.raid_teams_setzen() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then new.user_id = auth.uid(); else new.user_id = old.user_id; end if;
  new.geaendert_am = now();
  return new;
end $$;
revoke execute on function public.raid_teams_setzen() from public, anon, authenticated;
drop trigger if exists raid_teams_setzen on public.raid_teams;
create trigger raid_teams_setzen before insert or update on public.raid_teams for each row execute function public.raid_teams_setzen();

alter table public.raid_teams enable row level security;
drop policy if exists "raid_teams lesen" on public.raid_teams;
create policy "raid_teams lesen" on public.raid_teams for select to authenticated
  using ((select public.ist_mitglied()) or (select public.ist_admin()));
drop policy if exists "raid_teams anlegen" on public.raid_teams;
create policy "raid_teams anlegen" on public.raid_teams for insert to authenticated with check ((select public.ist_raid_planer()));
drop policy if exists "raid_teams aendern" on public.raid_teams;
create policy "raid_teams aendern" on public.raid_teams for update to authenticated
  using ((select public.ist_raid_planer())) with check ((select public.ist_raid_planer()));
drop policy if exists "raid_teams loeschen" on public.raid_teams;
create policy "raid_teams loeschen" on public.raid_teams for delete to authenticated using ((select public.ist_raid_planer()));
revoke all on public.raid_teams from anon, authenticated;
grant select, insert, delete on public.raid_teams to authenticated;
grant update (name, groesse, plaetze, notiz, sort) on public.raid_teams to authenticated;
grant all on public.raid_teams to service_role;

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'raid_teams') then
    alter publication supabase_realtime add table public.raid_teams;
  end if;
end $$;

commit;
