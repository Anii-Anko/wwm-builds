-- Update 47: News-Einträge löschen (nur Admins).
-- Einträge aus aktivitaet (Update 40) werden gelöscht. Seiten-Updates kommen von GitHub, deshalb merkt sich news_versteckt deren Schlüssel (z. B. "gh59").
begin;

drop policy if exists "aktivitaet loeschen" on public.aktivitaet;
create policy "aktivitaet loeschen" on public.aktivitaet for delete to authenticated
  using ((select public.ist_admin()));
grant delete on public.aktivitaet to authenticated;

create table if not exists public.news_versteckt (
  schluessel text primary key check (char_length(schluessel) between 1 and 40),
  erstellt_am timestamptz not null default now()
);
alter table public.news_versteckt enable row level security;
drop policy if exists "news versteckt lesen" on public.news_versteckt;
create policy "news versteckt lesen" on public.news_versteckt for select to authenticated
  using ((select public.ist_mitglied()) or (select public.ist_admin()));
drop policy if exists "news versteckt anlegen" on public.news_versteckt;
create policy "news versteckt anlegen" on public.news_versteckt for insert to authenticated
  with check ((select public.ist_admin()));
drop policy if exists "news versteckt loeschen" on public.news_versteckt;
create policy "news versteckt loeschen" on public.news_versteckt for delete to authenticated
  using ((select public.ist_admin()));
revoke all on public.news_versteckt from anon, authenticated;
grant select, insert, delete on public.news_versteckt to authenticated;
grant all on public.news_versteckt to service_role;

-- Live: Löschen/Ausblenden erscheint sofort bei allen
do $$ declare t text; begin
  foreach t in array array['news_versteckt'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

commit;
