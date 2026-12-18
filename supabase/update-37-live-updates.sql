-- Update 37: Neue/geänderte Builds, Wünsche, Feedback, Kommentare und Herzchen erscheinen sofort bei allen (Supabase Realtime, postgres_changes)
-- Kanal "live" ist privat (öffentliche Kanäle sind aus, siehe Update 4): nur Mitglieder dürfen ihn abonnieren.
-- Welche Zeilen ankommen, entscheidet weiterhin die RLS der Tabellen.
begin;

do $$ begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
end $$;

do $$ declare t text; begin
  foreach t in array array['builds','build_wuensche','build_wunsch_herzen','feedback','feedback_kommentare','feedback_likes'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

drop policy if exists "live lesen" on realtime.messages;
create policy "live lesen" on realtime.messages for select to authenticated
  using ((select realtime.topic()) = 'live' and (select public.ist_mitglied()));

commit;
