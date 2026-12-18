-- Update 34: Build-Wünsche (jemand möchte einen Build für einen Martial Path, den es noch nicht gibt)
-- Lesen und Anlegen: alle Mitglieder. Autor/Zeit setzt der Server. Löschen: eigene oder Admin.
begin;

create table if not exists public.build_wuensche (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  autor       text not null default '',
  pfad        text not null check (char_length(btrim(pfad)) between 1 and 60),
  kommentar   text not null default '' check (char_length(kommentar) <= 500),
  erstellt_am timestamptz not null default now()
);
create index if not exists build_wuensche_user_idx on public.build_wuensche (user_id);

-- Autor (Discord-Name), Nutzer und Zeit setzt der Server (gleiche Funktion wie bei Video-Kommentaren, Update 30)
drop trigger if exists build_wuensche_setzen on public.build_wuensche;
create trigger build_wuensche_setzen before insert or update on public.build_wuensche
for each row execute function public.galerie_setzen();

alter table public.build_wuensche enable row level security;

drop policy if exists "wuensche lesen" on public.build_wuensche;
create policy "wuensche lesen" on public.build_wuensche for select to authenticated
  using ((select public.ist_mitglied()) or (select public.ist_admin()));
drop policy if exists "wuensche anlegen" on public.build_wuensche;
create policy "wuensche anlegen" on public.build_wuensche for insert to authenticated
  with check ((user_id = (select auth.uid())) and ((select public.ist_mitglied()) or (select public.ist_admin())));
drop policy if exists "wuensche loeschen" on public.build_wuensche;
create policy "wuensche loeschen" on public.build_wuensche for delete to authenticated
  using ((select public.ist_admin()) or ((user_id = (select auth.uid())) and (select public.ist_mitglied())));

revoke all on public.build_wuensche from anon, authenticated;
grant select, insert, delete on public.build_wuensche to authenticated;
grant all on public.build_wuensche to service_role;

commit;
