-- Update 11: Pro Person merken, welche Builds schon angesehen wurden (Markierung „Neu“ / „Geändert“)
-- Am 21.12.2026 in der Datenbank ausgeführt.

-- Zeitpunkt des letzten Ansehens je Person und Build
create table if not exists public.builds_gesehen (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  build_id   uuid not null references public.builds on delete cascade,
  gesehen_am timestamptz not null default now(),
  primary key (user_id, build_id)
);
create index if not exists builds_gesehen_build_idx on public.builds_gesehen (build_id);
-- Stichtag je Person: alles, was davor angelegt/geändert wurde, gilt als gelesen
-- (wird beim ersten Besuch gesetzt und bei „Alle als gelesen markieren“ erneuert)
create table if not exists public.builds_gesehen_ab (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  ab      timestamptz not null default now()
);
alter table public.builds_gesehen    enable row level security;
alter table public.builds_gesehen_ab enable row level security;

-- Nur eigene Zeilen lesen/schreiben
drop policy if exists "gesehen eigene" on public.builds_gesehen;
create policy "gesehen eigene" on public.builds_gesehen for all to authenticated
  using (user_id = (select auth.uid()) and (select public.ist_mitglied()))
  with check (user_id = (select auth.uid()) and (select public.ist_mitglied()));
drop policy if exists "gesehen_ab eigene" on public.builds_gesehen_ab;
create policy "gesehen_ab eigene" on public.builds_gesehen_ab for all to authenticated
  using (user_id = (select auth.uid()) and (select public.ist_mitglied()))
  with check (user_id = (select auth.uid()) and (select public.ist_mitglied()));

revoke all on public.builds_gesehen, public.builds_gesehen_ab from anon;
grant select, insert, update, delete on public.builds_gesehen, public.builds_gesehen_ab to authenticated;
grant all on public.builds_gesehen, public.builds_gesehen_ab to service_role;

-- Stichtag holen (beim ersten Mal anlegen = jetzt)
create or replace function public.gesehen_start()
returns timestamptz language plpgsql security invoker set search_path = ''
as $$ declare t timestamptz; begin
  insert into public.builds_gesehen_ab (user_id) values (auth.uid()) on conflict (user_id) do nothing;
  select ab into t from public.builds_gesehen_ab where user_id = auth.uid();
  return t;
end $$;

-- Build als angesehen merken (Serverzeit)
create or replace function public.build_gesehen(bid uuid)
returns void language sql security invoker set search_path = ''
as $$ insert into public.builds_gesehen (user_id, build_id, gesehen_am) values (auth.uid(), bid, now())
      on conflict (user_id, build_id) do update set gesehen_am = now() $$;

-- Alle als gelesen markieren
create or replace function public.alle_builds_gesehen()
returns void language plpgsql security invoker set search_path = ''
as $$ begin
  insert into public.builds_gesehen_ab (user_id, ab) values (auth.uid(), now())
    on conflict (user_id) do update set ab = now();
  delete from public.builds_gesehen where user_id = auth.uid();
end $$;

revoke all on function public.gesehen_start(), public.build_gesehen(uuid), public.alle_builds_gesehen() from public, anon;
grant execute on function public.gesehen_start(), public.build_gesehen(uuid), public.alle_builds_gesehen() to authenticated;

-- Kontrolle
select tablename, policyname from pg_policies where tablename like 'builds_gesehen%';
