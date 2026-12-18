-- Gilden-Builds WWM: Datenbank-Schema
-- Einmal komplett im Supabase SQL Editor ausführen.

-- Mitglieder: wird nur von der Edge Function "verify-guild" befüllt
create table if not exists public.mitglieder (
  user_id      uuid primary key references auth.users on delete cascade,
  discord_id   text,
  discord_name text,
  geprueft_am  timestamptz not null default now()
);

-- Builds
create table if not exists public.builds (
  id            uuid primary key default gen_random_uuid(),
  owner         uuid not null default auth.uid() references auth.users on delete cascade,
  autor         text not null check (char_length(autor) between 1 and 60),
  titel         text not null check (char_length(titel) between 1 and 100),
  martial_path  text not null,
  tags          text[] not null default '{}',
  patch         text,
  daten         jsonb not null default '{}'::jsonb,  -- link, eintraege, rot, tipp
  erstellt_am   timestamptz not null default now(),
  geaendert_am  timestamptz not null default now()
);

alter table public.mitglieder enable row level security;
alter table public.builds     enable row level security;

-- Ist der angemeldete Nutzer geprüftes Gildenmitglied?
create or replace function public.ist_mitglied()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.mitglieder where user_id = auth.uid()) $$;

-- geaendert_am automatisch setzen
create or replace function public.setze_geaendert()
returns trigger language plpgsql set search_path = ''
as $$ begin new.geaendert_am = now(); new.owner = old.owner; return new; end $$;
drop trigger if exists builds_geaendert on public.builds;
create trigger builds_geaendert before update on public.builds
for each row execute function public.setze_geaendert();

-- Regeln: Lesen und Schreiben nur für geprüfte Gildenmitglieder
drop policy if exists "builds lesen" on public.builds;
create policy "builds lesen" on public.builds for select to authenticated using (public.ist_mitglied());

drop policy if exists "builds anlegen" on public.builds;
create policy "builds anlegen" on public.builds for insert to authenticated
  with check (owner = auth.uid() and public.ist_mitglied());

drop policy if exists "eigene builds aendern" on public.builds;
create policy "eigene builds aendern" on public.builds for update to authenticated
  using (owner = auth.uid() and public.ist_mitglied()) with check (owner = auth.uid());

drop policy if exists "eigene builds loeschen" on public.builds;
create policy "eigene builds loeschen" on public.builds for delete to authenticated
  using (owner = auth.uid() and public.ist_mitglied());

drop policy if exists "eigenen status lesen" on public.mitglieder;
create policy "eigenen status lesen" on public.mitglieder for select to authenticated
  using (user_id = auth.uid());

-- Zugriffe für die Data API (automatische Freigabe ist aus)
grant usage on schema public to authenticated, service_role;
revoke all on public.builds from anon;
grant select on public.builds to authenticated;
grant insert, update, delete on public.builds to authenticated;
grant select on public.mitglieder to authenticated;
grant all on public.mitglieder, public.builds to service_role;
revoke execute on function public.ist_mitglied() from anon, public;
grant execute on function public.ist_mitglied() to authenticated;
