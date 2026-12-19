-- Update 40: Aktivitäts-Log („Neuigkeiten“). Trigger schreiben mit, was auf der Seite passiert:
-- neue/geänderte/gelöschte Builds, neues Feedback und Status-Änderungen, Videos, Build-Wünsche (neu/erfüllt), Kommentare.
-- Nur Aktionen angemeldeter Nutzer (auth.uid() gesetzt): Importe, Migrationen und Kaskaden beim Löschen eines Kontos erscheinen nicht.
-- Build-Änderungen derselben Person am selben Build werden 30 Minuten lang zusammengefasst (nicht jedes Speichern ein Eintrag).
-- Einträge älter als 180 Tage werden beim Schreiben entfernt. Lesen: Mitglieder/Admins. Schreiben: nur die Trigger.
begin;

create table if not exists public.aktivitaet (
  id      bigint generated always as identity primary key,
  zeit    timestamptz not null default now(),
  user_id uuid references auth.users on delete set null,
  wer     text not null default '',
  art     text not null check (art in ('build','feedback','video','wunsch','kommentar')),
  aktion  text not null check (aktion in ('neu','geaendert','status','erfuellt','geloescht')),
  ref     text,            -- Build-ID, Feedback-ID, Video-ID, Wunsch-ID
  titel   text not null default '',
  info    text not null default ''
);
create index if not exists aktivitaet_zeit_idx on public.aktivitaet (zeit desc);
create index if not exists aktivitaet_user_idx on public.aktivitaet (user_id);

alter table public.aktivitaet enable row level security;
drop policy if exists "aktivitaet lesen" on public.aktivitaet;
create policy "aktivitaet lesen" on public.aktivitaet for select to authenticated
  using ((select public.ist_mitglied()) or (select public.ist_admin()));
revoke all on public.aktivitaet from anon, authenticated;
grant select on public.aktivitaet to authenticated;
grant all on public.aktivitaet to service_role;

create or replace function public.akt_log(p_art text, p_aktion text, p_ref text, p_titel text, p_info text)
returns void language plpgsql security definer set search_path = ''
as $$
declare uid uuid := auth.uid();
begin
  if uid is null then return; end if;
  if p_art = 'build' and p_aktion = 'geaendert' and exists (
    select 1 from public.aktivitaet where art = 'build' and ref = p_ref and user_id = uid
      and aktion in ('neu','geaendert') and zeit > now() - interval '30 minutes') then
    return;
  end if;
  insert into public.aktivitaet (user_id, wer, art, aktion, ref, titel, info)
  values (uid,
    coalesce((select discord_name from public.mitglieder where user_id = uid), 'Admin'),
    p_art, p_aktion, p_ref, left(coalesce(p_titel, ''), 120), left(coalesce(p_info, ''), 160));
  delete from public.aktivitaet where zeit < now() - interval '180 days';
end $$;
revoke execute on function public.akt_log(text, text, text, text, text) from public, anon, authenticated;

create or replace function public.akt_trigger() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare t text;
begin
  if tg_table_name = 'builds' then
    if tg_op = 'INSERT' and coalesce(new.quelle, 'user') <> 'import' then
      perform public.akt_log('build', 'neu', new.id::text, new.titel, new.martial_path);
    elsif tg_op = 'UPDATE' and coalesce(new.quelle, 'user') <> 'import'
      and (new.titel, new.martial_path, new.tags, new.patch, new.daten) is distinct from (old.titel, old.martial_path, old.tags, old.patch, old.daten) then
      perform public.akt_log('build', 'geaendert', new.id::text, new.titel, new.martial_path);
    elsif tg_op = 'DELETE' and coalesce(old.quelle, 'user') <> 'import' then
      perform public.akt_log('build', 'geloescht', old.id::text, old.titel, old.martial_path);
    end if;

  elsif tg_table_name = 'feedback' then
    if tg_op = 'INSERT' then
      perform public.akt_log('feedback', 'neu', new.id::text, new.kategorie, new.text);
    elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
      perform public.akt_log('feedback', 'status', new.id::text, new.kategorie, new.status || '|' || new.text);
    elsif tg_op = 'DELETE' then
      perform public.akt_log('feedback', 'geloescht', old.id::text, old.kategorie, old.text);
    end if;

  elsif tg_table_name = 'videos' then
    if tg_op = 'INSERT' then
      perform public.akt_log('video', 'neu', new.id::text, new.titel, '');
    elsif tg_op = 'DELETE' then
      perform public.akt_log('video', 'geloescht', old.id::text, old.titel, '');
    end if;

  elsif tg_table_name = 'build_wuensche' then
    if tg_op = 'INSERT' then
      perform public.akt_log('wunsch', 'neu', new.id::text, new.pfad, new.kommentar);
    elsif tg_op = 'UPDATE' and old.build_id is null and new.build_id is not null then
      select b.titel into t from public.builds b where b.id = new.build_id;
      perform public.akt_log('wunsch', 'erfuellt', new.build_id::text, new.pfad, coalesce(t, ''));
    end if;

  elsif tg_table_name = 'feedback_kommentare' and tg_op = 'INSERT' then
    select left(f.text, 80) into t from public.feedback f where f.id = new.feedback_id;
    perform public.akt_log('kommentar', 'neu', 'f' || new.feedback_id, coalesce(t, ''), new.text);

  elsif tg_table_name = 'video_kommentare' and tg_op = 'INSERT' then
    select v.titel into t from public.videos v where v.id = new.video_id;
    perform public.akt_log('kommentar', 'neu', 'v' || new.video_id, coalesce(t, ''), new.text);
  end if;
  return null;
end $$;
revoke execute on function public.akt_trigger() from public, anon, authenticated;

do $$ declare t text; begin
  foreach t in array array['builds','feedback','videos','build_wuensche','feedback_kommentare','video_kommentare'] loop
    execute format('drop trigger if exists akt_log on public.%I', t);
    execute format('create trigger akt_log after insert or update or delete on public.%I for each row execute function public.akt_trigger()', t);
  end loop;
end $$;

-- Live: neue Einträge erscheinen sofort (Kanal "live", Update 37)
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'aktivitaet') then
    alter publication supabase_realtime add table public.aktivitaet;
  end if;
end $$;

-- Startbestand: vorhandene Builds, Feedback, Videos und Wünsche als „neu“ eintragen, damit die Liste nicht leer beginnt
insert into public.aktivitaet (zeit, user_id, wer, art, aktion, ref, titel, info)
select b.erstellt_am, b.owner, coalesce(m.discord_name, b.autor), 'build', 'neu', b.id::text, b.titel, b.martial_path
from public.builds b left join public.mitglieder m on m.user_id = b.owner
where coalesce(b.quelle, 'user') <> 'import' and b.erstellt_am > now() - interval '180 days'
  and not exists (select 1 from public.aktivitaet a where a.art = 'build' and a.ref = b.id::text);
insert into public.aktivitaet (zeit, user_id, wer, art, aktion, ref, titel, info)
select f.erstellt_am, f.user_id, f.autor, 'feedback', 'neu', f.id::text, f.kategorie, left(f.text, 160)
from public.feedback f
where f.erstellt_am > now() - interval '180 days'
  and not exists (select 1 from public.aktivitaet a where a.art = 'feedback' and a.ref = f.id::text);
insert into public.aktivitaet (zeit, user_id, wer, art, aktion, ref, titel, info)
select v.erstellt_am, v.user_id, v.autor, 'video', 'neu', v.id::text, v.titel, ''
from public.videos v
where v.erstellt_am > now() - interval '180 days'
  and not exists (select 1 from public.aktivitaet a where a.art = 'video' and a.ref = v.id::text);
insert into public.aktivitaet (zeit, user_id, wer, art, aktion, ref, titel, info)
select w.erstellt_am, w.user_id, w.autor, 'wunsch', 'neu', w.id::text, w.pfad, left(w.kommentar, 160)
from public.build_wuensche w
where w.erstellt_am > now() - interval '180 days'
  and not exists (select 1 from public.aktivitaet a where a.art = 'wunsch' and a.ref = w.id::text);

commit;
