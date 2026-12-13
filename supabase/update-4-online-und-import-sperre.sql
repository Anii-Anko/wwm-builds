-- Update 4: Online-Anzeige (Realtime Presence) nur für Mitglieder + Import nur noch durch Betreiber
-- Einmal im Supabase SQL Editor ausführen. Zusätzlich: Realtime > Settings > "Allow public access to channels" AUS.

-- Presence auf dem privaten Kanal "online"
drop policy if exists "online lesen" on realtime.messages;
create policy "online lesen" on realtime.messages for select to authenticated
  using (realtime.topic() = 'online' and realtime.messages.extension = 'presence' and public.ist_mitglied());
drop policy if exists "online senden" on realtime.messages;
create policy "online senden" on realtime.messages for insert to authenticated
  with check (realtime.topic() = 'online' and realtime.messages.extension = 'presence' and public.ist_mitglied());

-- Icons: Mitglieder dürfen nur lesen (Import läuft über den SQL Editor)
drop policy if exists "icons anlegen" on public.icons;
drop policy if exists "icons aendern" on public.icons;
revoke insert, update, delete on public.icons from authenticated, anon;

-- Builds: Über die Website angelegte Builds sind immer "user", nie "import"
create or replace function public.setze_autor()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    new.quelle = old.quelle; new.autor = old.autor; return new;
  end if;
  if auth.uid() is not null then new.quelle = 'user'; end if;
  if new.quelle = 'import' then
    new.autor = 'Import';
  else
    new.autor = coalesce((select discord_name from public.mitglieder where user_id = auth.uid()), new.autor);
  end if;
  return new;
end $$;
