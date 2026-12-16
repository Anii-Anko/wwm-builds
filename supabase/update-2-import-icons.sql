-- Update 2: Quelle (User/Import), Autor automatisch = Discord-Name, Icons-Tabelle
-- Einmal im Supabase SQL Editor ausführen.

alter table public.builds add column if not exists quelle text not null default 'user';
alter table public.builds drop constraint if exists builds_quelle_check;
alter table public.builds add constraint builds_quelle_check check (quelle in ('user','import'));

-- Autor: bei eigenen Builds immer der geprüfte Discord-Name, bei Importen "Import"
create or replace function public.setze_autor()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    new.quelle = old.quelle; new.autor = old.autor; return new;
  end if;
  if new.quelle = 'import' then
    new.autor = 'Import';
  else
    new.autor = coalesce((select discord_name from public.mitglieder where user_id = auth.uid()), new.autor);
  end if;
  return new;
end $$;
drop trigger if exists builds_autor on public.builds;
create trigger builds_autor before insert or update on public.builds
for each row execute function public.setze_autor();

-- Icons (Set- und Mystic-Skill-Symbole), nur für Mitglieder sichtbar
create table if not exists public.icons (
  key  text primary key check (key ~ '^(set|ms):'),
  data text not null check (char_length(data) < 40000 and data like 'data:image/png;base64,%')
);
alter table public.icons enable row level security;
drop policy if exists "icons lesen" on public.icons;
create policy "icons lesen" on public.icons for select to authenticated using (public.ist_mitglied());
drop policy if exists "icons anlegen" on public.icons;
create policy "icons anlegen" on public.icons for insert to authenticated with check (public.ist_mitglied());
drop policy if exists "icons aendern" on public.icons;
create policy "icons aendern" on public.icons for update to authenticated using (public.ist_mitglied()) with check (public.ist_mitglied());
revoke all on public.icons from anon;
grant select, insert, update on public.icons to authenticated;
grant all on public.icons to service_role;
