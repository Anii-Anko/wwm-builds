-- Update 33: Kommentare zu Feedback-Einträgen
-- Lesen und Schreiben: alle Mitglieder. Autor/Zeit setzt der Server. Löschen: eigene oder Admin.
begin;

create table if not exists public.feedback_kommentare (
  id          bigint generated always as identity primary key,
  feedback_id bigint not null references public.feedback on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  autor       text not null default '',
  text        text not null check (char_length(btrim(text)) between 1 and 1000),
  erstellt_am timestamptz not null default now()
);
create index if not exists feedback_kommentare_feedback_idx on public.feedback_kommentare (feedback_id);
create index if not exists feedback_kommentare_user_idx on public.feedback_kommentare (user_id);

-- Autor (Discord-Name), Nutzer und Zeit setzt der Server (gleiche Funktion wie bei Video-Kommentaren, Update 30)
drop trigger if exists feedback_kommentare_setzen on public.feedback_kommentare;
create trigger feedback_kommentare_setzen before insert or update on public.feedback_kommentare
for each row execute function public.galerie_setzen();

alter table public.feedback_kommentare enable row level security;

drop policy if exists "fb kommentare lesen" on public.feedback_kommentare;
create policy "fb kommentare lesen" on public.feedback_kommentare for select to authenticated
  using ((select public.ist_mitglied()) or (select public.ist_admin()));
drop policy if exists "fb kommentare anlegen" on public.feedback_kommentare;
create policy "fb kommentare anlegen" on public.feedback_kommentare for insert to authenticated
  with check ((user_id = (select auth.uid())) and ((select public.ist_mitglied()) or (select public.ist_admin())));
drop policy if exists "fb kommentare loeschen" on public.feedback_kommentare;
create policy "fb kommentare loeschen" on public.feedback_kommentare for delete to authenticated
  using ((select public.ist_admin()) or ((user_id = (select auth.uid())) and (select public.ist_mitglied())));

revoke all on public.feedback_kommentare from anon, authenticated;
grant select, insert, delete on public.feedback_kommentare to authenticated;
grant all on public.feedback_kommentare to service_role;

commit;
