-- Update 55: Emoji-Reaktionen auf Feedback-Einträge und Kommentare (wie bei Discord)
-- Eine Reaktion = ein Emoji einer Person auf einen Eintrag ODER einen Kommentar. Gleiche Emojis werden in der Ansicht gestapelt.
-- Lesen und reagieren: alle Mitglieder. Autor/Nutzer/Zeit setzt der Server. Entfernen: nur die eigene Reaktion.
begin;

create table if not exists public.feedback_reaktionen (
  id           bigint generated always as identity primary key,
  feedback_id  bigint references public.feedback on delete cascade,
  kommentar_id bigint references public.feedback_kommentare on delete cascade,
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  autor        text not null default '',
  emoji        text not null check (char_length(emoji) between 1 and 16),
  erstellt_am  timestamptz not null default now(),
  check ((feedback_id is null) <> (kommentar_id is null))
);
create unique index if not exists feedback_reaktionen_f_uq on public.feedback_reaktionen (feedback_id, user_id, emoji) where feedback_id is not null;
create unique index if not exists feedback_reaktionen_k_uq on public.feedback_reaktionen (kommentar_id, user_id, emoji) where kommentar_id is not null;
create index if not exists feedback_reaktionen_k_idx on public.feedback_reaktionen (kommentar_id);
create index if not exists feedback_reaktionen_user_idx on public.feedback_reaktionen (user_id);

-- Autor (Discord-Name), Nutzer und Zeit setzt der Server (Funktion aus Update 30)
drop trigger if exists feedback_reaktionen_setzen on public.feedback_reaktionen;
create trigger feedback_reaktionen_setzen before insert or update on public.feedback_reaktionen
for each row execute function public.galerie_setzen();

alter table public.feedback_reaktionen enable row level security;

drop policy if exists "fb reaktionen lesen" on public.feedback_reaktionen;
create policy "fb reaktionen lesen" on public.feedback_reaktionen for select to authenticated
  using ((select public.ist_mitglied()) or (select public.ist_admin()));
drop policy if exists "fb reaktionen anlegen" on public.feedback_reaktionen;
create policy "fb reaktionen anlegen" on public.feedback_reaktionen for insert to authenticated
  with check ((user_id = (select auth.uid())) and ((select public.ist_mitglied()) or (select public.ist_admin())));
drop policy if exists "fb reaktionen loeschen" on public.feedback_reaktionen;
create policy "fb reaktionen loeschen" on public.feedback_reaktionen for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.feedback_reaktionen from anon, authenticated;
grant select, insert, delete on public.feedback_reaktionen to authenticated;
grant all on public.feedback_reaktionen to service_role;

-- Live-Aktualisierung
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'feedback_reaktionen') then
    alter publication supabase_realtime add table public.feedback_reaktionen;
  end if;
end $$;

commit;
