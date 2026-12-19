-- Update 43: Builds als privaten Entwurf speichern. Ein Entwurf (Spalte entwurf = true) ist nur für den Ersteller sichtbar:
-- nicht in der Liste anderer, nicht in den News (Aktivitäts-Log, Update 40), nicht in den Profil-Zahlen, nicht per Link teilbar.
-- Beim Veröffentlichen (entwurf true -> false) erscheint der Build als „neu“ in den News und bei den anderen als neuer Build.
-- Wird ein veröffentlichter Build wieder zum Entwurf, verschwinden seine News-Einträge und ein Teilen-Link wird ungültig.
-- Einmal im Supabase SQL Editor ausführen.
begin;

alter table public.builds add column if not exists entwurf boolean not null default false;
create index if not exists builds_entwurf_idx on public.builds (owner) where entwurf;

-- Lesen: Mitglieder sehen alle veröffentlichten Builds, Entwürfe nur der Ersteller
alter policy "builds lesen" on public.builds
  using ((select public.ist_mitglied()) and (not entwurf or owner = (select auth.uid())));

-- Veröffentlichen zählt als neu erstellt (Markierung „Neu“ bei den anderen), sonst bleiben Ersteller und Erstelldatum fest
create or replace function public.setze_geaendert()
returns trigger language plpgsql set search_path = ''
as $$ begin
  new.geaendert_am = now(); new.owner = old.owner;
  new.erstellt_am = case when old.entwurf and not new.entwurf then now() else old.erstellt_am end;
  return new;
end $$;

-- News: Entwürfe werden nicht mitgeschrieben (Trigger-Bedingungen statt eines Triggers für alles)
drop trigger if exists akt_log on public.builds;
drop trigger if exists akt_log_neu on public.builds;
drop trigger if exists akt_log_aendern on public.builds;
drop trigger if exists akt_log_loeschen on public.builds;
create trigger akt_log_neu after insert on public.builds
  for each row when (not new.entwurf) execute function public.akt_trigger();
create trigger akt_log_aendern after update on public.builds
  for each row when (not old.entwurf and not new.entwurf) execute function public.akt_trigger();
create trigger akt_log_loeschen after delete on public.builds
  for each row when (not old.entwurf) execute function public.akt_trigger();

-- Wechsel Entwurf <-> veröffentlicht
create or replace function public.build_entwurf_wechsel() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.entwurf then
    -- wieder privat: News-Einträge entfernen, Teilen-Link widerrufen
    delete from public.aktivitaet where art = 'build' and ref = new.id::text;
    delete from public.build_freigaben where build_id = new.id;
  elsif coalesce(new.quelle, 'user') <> 'import' then
    perform public.akt_log('build', 'neu', new.id::text, new.titel, new.martial_path);
  end if;
  return null;
end $$;
revoke execute on function public.build_entwurf_wechsel() from public, anon, authenticated;

drop trigger if exists build_entwurf_wechsel on public.builds;
create trigger build_entwurf_wechsel after update of entwurf on public.builds
  for each row when (old.entwurf is distinct from new.entwurf) execute function public.build_entwurf_wechsel();

-- Teilen per Link (Update 25): nicht für Entwürfe (Ausschalten geht immer)
create or replace function public.build_teilen(p_build uuid, p_aktion text default 'an')
returns text language plpgsql volatile security definer set search_path = ''
as $$
declare v text;
begin
  if p_aktion not in ('an','neu','aus') then raise exception 'unbekannte Aktion' using errcode = '22023'; end if;
  if not public.ist_mitglied() or not exists (
    select 1 from public.builds b
    where b.id = p_build and ((b.owner = auth.uid() and b.quelle = 'user') or public.ist_admin())
  ) then raise exception 'nicht erlaubt' using errcode = '42501'; end if;

  if p_aktion = 'aus' then
    delete from public.build_freigaben where build_id = p_build;
    return null;
  end if;
  if exists (select 1 from public.builds b where b.id = p_build and b.entwurf) then
    raise exception 'Entwürfe können nicht geteilt werden' using errcode = '42501';
  end if;
  if p_aktion = 'an' then
    select f.token into v from public.build_freigaben f where f.build_id = p_build;
    if v is not null then return v; end if;
  end if;
  v := replace(gen_random_uuid()::text, '-', '');
  insert into public.build_freigaben (build_id, token, erstellt_von) values (p_build, v, auth.uid())
  on conflict (build_id) do update set token = excluded.token, erstellt_von = excluded.erstellt_von, erstellt_am = now();
  return v;
end $$;
revoke execute on function public.build_teilen(uuid, text) from public, anon;
grant execute on function public.build_teilen(uuid, text) to authenticated;

-- Profile (Update 38/39): Entwürfe zählen nicht als geteilte Builds
create or replace function public.mitglieder_profile()
returns table (
  user_id uuid, name text, seit timestamptz,
  builds int, feedbacks int, erledigt int, kommentare int, videos int, wuensche_erfuellt int, herzen int,
  abzeichen text
)
language sql stable security definer set search_path = ''
as $$
  select m.user_id,
    coalesce(m.discord_name, 'Mitglied'),
    coalesce(u.created_at, m.geprueft_am),
    (select count(*) from public.builds b where b.owner = m.user_id and coalesce(b.quelle,'user') <> 'import' and not b.entwurf)::int,
    (select count(*) from public.feedback f where f.user_id = m.user_id)::int,
    (select count(*) from public.feedback f where f.user_id = m.user_id and f.status = 'erledigt')::int,
    ((select count(*) from public.feedback_kommentare k where k.user_id = m.user_id)
      + (select count(*) from public.video_kommentare k where k.user_id = m.user_id))::int,
    (select count(*) from public.videos v where v.user_id = m.user_id)::int,
    (select count(*) from public.build_wuensche w join public.builds b on b.id = w.build_id
       where b.owner = m.user_id and w.user_id is distinct from m.user_id and not b.entwurf)::int,
    ((select count(*) from public.feedback_likes l join public.feedback f on f.id = l.feedback_id
       where f.user_id = m.user_id and l.user_id <> m.user_id)
      + (select count(*) from public.build_sterne s join public.builds b on b.id = s.build_id
       where b.owner = m.user_id and s.user_id <> m.user_id)
      + (select count(*) from public.build_wunsch_herzen h join public.build_wuensche w on w.id = h.wunsch_id
       where w.user_id = m.user_id and h.user_id <> m.user_id))::int,
    m.abzeichen
  from public.mitglieder m
  left join auth.users u on u.id = m.user_id
  where (select public.ist_mitglied()) or (select public.ist_admin())
$$;
revoke all on function public.mitglieder_profile() from public, anon;
grant execute on function public.mitglieder_profile() to authenticated;

commit;

-- Kontrolle
select tgname from pg_trigger where tgrelid = 'public.builds'::regclass and not tgisinternal order by tgname;
