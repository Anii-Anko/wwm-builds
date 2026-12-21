-- NICHT AUSFÜHREN: überholt. Fremde Builds sind auf der Website absichtlich auch für Admins gesperrt; es gelten die Regeln aus Update 29 und 51.
-- Update 10: Builds ändern/löschen nur durch den Ersteller (Import-Builds nur Admins), Admins dürfen alles
-- Einmal im Supabase SQL Editor ausführen.

-- Ändern: eigener Build (nicht Import) oder Admin
drop policy if exists "eigene builds aendern" on public.builds;
create policy "eigene builds aendern" on public.builds for update to authenticated
  using (public.ist_mitglied() and ((owner = auth.uid() and quelle = 'user') or public.ist_admin()))
  with check (public.ist_mitglied() and ((owner = auth.uid() and quelle = 'user') or public.ist_admin()));

-- Löschen: eigener Build (nicht Import) oder Admin
drop policy if exists "eigene builds loeschen" on public.builds;
create policy "eigene builds loeschen" on public.builds for delete to authenticated
  using (public.ist_mitglied() and ((owner = auth.uid() and quelle = 'user') or public.ist_admin()));

-- Anlegen: nur im eigenen Namen (bleibt wie bisher)
drop policy if exists "builds anlegen" on public.builds;
create policy "builds anlegen" on public.builds for insert to authenticated
  with check (owner = auth.uid() and public.ist_mitglied());

-- Ersteller, Autor und Quelle bleiben beim Ändern immer unverändert (Trigger)
create or replace function public.setze_geaendert()
returns trigger language plpgsql set search_path = ''
as $$ begin new.geaendert_am = now(); new.owner = old.owner; new.erstellt_am = old.erstellt_am; return new; end $$;

-- Kontrolle: zeigt die aktiven Regeln der Tabelle builds
select policyname, cmd from pg_policies where tablename = 'builds' order by cmd;
