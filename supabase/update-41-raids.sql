-- Update 41: Raids. Wochenplan für 10er-Raids, Rollen-Slots (Tank/Heal/DPS, optional mit empfohlenem Build),
-- Anmeldungen als Kandidat, feste Plätze vergeben die Raid-Planer. Allgemeine Rollen je Mitglied (Einstellungen),
-- Raid-Guides pro Boss (Video + Text) mit Kommentaren. Neue Raids und Guides erscheinen in den News (aktivitaet).
-- Raid-Planer: Admins plus Einträge in raid_planer (Start: Hrucz). Weitere: insert into public.raid_planer (user_id) values ('<user-id>');
begin;

-- ===== Raid-Planer =====
create table if not exists public.raid_planer (
  user_id uuid primary key references auth.users on delete cascade
);
alter table public.raid_planer enable row level security;
revoke all on public.raid_planer from anon, authenticated;
grant all on public.raid_planer to service_role;
insert into public.raid_planer (user_id)
select user_id from public.mitglieder where discord_name = 'Hrucz'
on conflict do nothing;

create or replace function public.ist_raid_planer()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = auth.uid())
           or exists (select 1 from public.raid_planer where user_id = auth.uid()) $$;
revoke execute on function public.ist_raid_planer() from anon, public;
grant execute on function public.ist_raid_planer() to authenticated;

-- ===== Allgemeine Rollen je Mitglied („Ich kann Tank/Heal/DPS“) =====
create table if not exists public.raid_rollen (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  rollen  text[] not null default '{}' check (rollen <@ array['tank','heal','dps']::text[]),
  geaendert_am timestamptz not null default now()
);
alter table public.raid_rollen enable row level security;
drop policy if exists "raid_rollen lesen" on public.raid_rollen;
create policy "raid_rollen lesen" on public.raid_rollen for select to authenticated
  using ((select public.ist_mitglied()) or (select public.ist_admin()));
drop policy if exists "raid_rollen anlegen" on public.raid_rollen;
create policy "raid_rollen anlegen" on public.raid_rollen for insert to authenticated
  with check (user_id = (select auth.uid()) and ((select public.ist_mitglied()) or (select public.ist_admin())));
drop policy if exists "raid_rollen aendern" on public.raid_rollen;
create policy "raid_rollen aendern" on public.raid_rollen for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "raid_rollen loeschen" on public.raid_rollen;
create policy "raid_rollen loeschen" on public.raid_rollen for delete to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.raid_rollen from anon, authenticated;
grant select, insert, delete on public.raid_rollen to authenticated;
grant update (rollen, geaendert_am) on public.raid_rollen to authenticated;
grant all on public.raid_rollen to service_role;

-- ===== Guides pro Boss =====
create table if not exists public.raid_guides (
  id           bigint generated always as identity primary key,
  boss         text not null check (char_length(btrim(boss)) between 1 and 80),
  video        text not null default '' check (video = '' or (video ~* '^https://' and char_length(video) <= 500)),
  text         text not null default '' check (char_length(text) <= 20000),
  user_id      uuid default auth.uid() references auth.users on delete set null,
  autor        text not null default '',
  erstellt_am  timestamptz not null default now(),
  geaendert_am timestamptz not null default now()
);
create unique index if not exists raid_guides_boss_idx on public.raid_guides (lower(btrim(boss)));

create table if not exists public.raid_guide_kommentare (
  id          bigint generated always as identity primary key,
  guide_id    bigint not null references public.raid_guides on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  autor       text not null default '',
  text        text not null check (char_length(btrim(text)) between 1 and 1000),
  erstellt_am timestamptz not null default now()
);
create index if not exists raid_guide_kommentare_guide_idx on public.raid_guide_kommentare (guide_id);
create index if not exists raid_guide_kommentare_user_idx on public.raid_guide_kommentare (user_id);

-- ===== Raids (Termine) und Anmeldungen =====
-- slots: [{"r":"tank|heal|dps","b":"<build-id>"|null}, …], höchstens 10
create table if not exists public.raids (
  id           bigint generated always as identity primary key,
  boss         text not null check (char_length(btrim(boss)) between 1 and 80),
  termin       timestamptz not null,
  notiz        text not null default '' check (char_length(notiz) <= 1000),
  slots        jsonb not null default '[]' check (jsonb_typeof(slots) = 'array' and jsonb_array_length(slots) between 1 and 10),
  user_id      uuid default auth.uid() references auth.users on delete set null,
  autor        text not null default '',
  erstellt_am  timestamptz not null default now()
);
create index if not exists raids_termin_idx on public.raids (termin desc);

create table if not exists public.raid_anmeldungen (
  id          bigint generated always as identity primary key,
  raid_id     bigint not null references public.raids on delete cascade,
  user_id     uuid not null references auth.users on delete cascade,
  name        text not null default '',
  rolle       text not null check (rolle in ('tank','heal','dps')),
  slot        int check (slot between 0 and 9),
  erstellt_am timestamptz not null default now(),
  unique (raid_id, user_id, rolle)
);
create index if not exists raid_anmeldungen_raid_idx on public.raid_anmeldungen (raid_id);
create index if not exists raid_anmeldungen_user_idx on public.raid_anmeldungen (user_id);
-- Ein Platz je Raid nur einmal, jede Person höchstens auf einem festen Platz
create unique index if not exists raid_anmeldungen_slot_idx on public.raid_anmeldungen (raid_id, slot) where slot is not null;
create unique index if not exists raid_anmeldungen_fest_idx on public.raid_anmeldungen (raid_id, user_id) where slot is not null;

-- Autor/Name und Zeiten setzt der Server
create or replace function public.raid_setzen() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'raid_anmeldungen' then
    if tg_op = 'INSERT' then
      new.name = coalesce((select discord_name from public.mitglieder where user_id = new.user_id), '');
      new.erstellt_am = now();
      -- Nur Planer vergeben feste Plätze; der Platz muss zur Rolle passen
      if new.slot is not null and not (select public.ist_raid_planer()) then new.slot = null; end if;
    else
      new.user_id = old.user_id; new.raid_id = old.raid_id; new.rolle = old.rolle; new.name = old.name; new.erstellt_am = old.erstellt_am;
    end if;
    if new.slot is not null and coalesce((select r.slots -> new.slot ->> 'r' from public.raids r where r.id = new.raid_id), '') <> new.rolle then
      raise exception 'Platz passt nicht zur Rolle';
    end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.user_id = auth.uid();
    new.autor = coalesce((select discord_name from public.mitglieder where user_id = auth.uid()), 'Admin');
    new.erstellt_am = now();
  else
    new.user_id = old.user_id; new.autor = old.autor; new.erstellt_am = old.erstellt_am;
  end if;
  if tg_table_name = 'raid_guides' then new.geaendert_am = now(); end if;
  return new;
end $$;
revoke execute on function public.raid_setzen() from public, anon, authenticated;

drop trigger if exists raid_setzen on public.raids;
create trigger raid_setzen before insert or update on public.raids for each row execute function public.raid_setzen();
drop trigger if exists raid_setzen on public.raid_guides;
create trigger raid_setzen before insert or update on public.raid_guides for each row execute function public.raid_setzen();
drop trigger if exists raid_setzen on public.raid_guide_kommentare;
create trigger raid_setzen before insert or update on public.raid_guide_kommentare for each row execute function public.raid_setzen();
drop trigger if exists raid_setzen on public.raid_anmeldungen;
create trigger raid_setzen before insert or update on public.raid_anmeldungen for each row execute function public.raid_setzen();

-- Werden Slots eines Raids geändert, verlieren Plätze, die es nicht mehr gibt oder deren Rolle sich geändert hat, ihre Zuteilung
create or replace function public.raid_slots_pruefen() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.slots is distinct from old.slots then
    update public.raid_anmeldungen a set slot = null
    where a.raid_id = new.id and a.slot is not null
      and coalesce(new.slots -> a.slot ->> 'r', '') <> a.rolle;
  end if;
  return null;
end $$;
revoke execute on function public.raid_slots_pruefen() from public, anon, authenticated;
drop trigger if exists raid_slots_pruefen on public.raids;
create trigger raid_slots_pruefen after update on public.raids for each row execute function public.raid_slots_pruefen();

-- ===== Rechte =====
alter table public.raids enable row level security;
alter table public.raid_anmeldungen enable row level security;
alter table public.raid_guides enable row level security;
alter table public.raid_guide_kommentare enable row level security;

drop policy if exists "raids lesen" on public.raids;
create policy "raids lesen" on public.raids for select to authenticated
  using ((select public.ist_mitglied()) or (select public.ist_admin()));
drop policy if exists "raids anlegen" on public.raids;
create policy "raids anlegen" on public.raids for insert to authenticated with check ((select public.ist_raid_planer()));
drop policy if exists "raids aendern" on public.raids;
create policy "raids aendern" on public.raids for update to authenticated
  using ((select public.ist_raid_planer())) with check ((select public.ist_raid_planer()));
drop policy if exists "raids loeschen" on public.raids;
create policy "raids loeschen" on public.raids for delete to authenticated using ((select public.ist_raid_planer()));

drop policy if exists "anmeldungen lesen" on public.raid_anmeldungen;
create policy "anmeldungen lesen" on public.raid_anmeldungen for select to authenticated
  using ((select public.ist_mitglied()) or (select public.ist_admin()));
-- Selbst eintragen (Mitglieder) oder Planer tragen jemanden ein
drop policy if exists "anmeldungen anlegen" on public.raid_anmeldungen;
create policy "anmeldungen anlegen" on public.raid_anmeldungen for insert to authenticated
  with check ((select public.ist_raid_planer())
    or (user_id = (select auth.uid()) and (select public.ist_mitglied())));
-- Plätze vergeben: nur Planer
drop policy if exists "anmeldungen aendern" on public.raid_anmeldungen;
create policy "anmeldungen aendern" on public.raid_anmeldungen for update to authenticated
  using ((select public.ist_raid_planer())) with check ((select public.ist_raid_planer()));
drop policy if exists "anmeldungen loeschen" on public.raid_anmeldungen;
create policy "anmeldungen loeschen" on public.raid_anmeldungen for delete to authenticated
  using ((select public.ist_raid_planer()) or user_id = (select auth.uid()));

drop policy if exists "guides lesen" on public.raid_guides;
create policy "guides lesen" on public.raid_guides for select to authenticated
  using ((select public.ist_mitglied()) or (select public.ist_admin()));
drop policy if exists "guides anlegen" on public.raid_guides;
create policy "guides anlegen" on public.raid_guides for insert to authenticated with check ((select public.ist_raid_planer()));
drop policy if exists "guides aendern" on public.raid_guides;
create policy "guides aendern" on public.raid_guides for update to authenticated
  using ((select public.ist_raid_planer())) with check ((select public.ist_raid_planer()));
drop policy if exists "guides loeschen" on public.raid_guides;
create policy "guides loeschen" on public.raid_guides for delete to authenticated using ((select public.ist_raid_planer()));

drop policy if exists "guide_kommentare lesen" on public.raid_guide_kommentare;
create policy "guide_kommentare lesen" on public.raid_guide_kommentare for select to authenticated
  using ((select public.ist_mitglied()) or (select public.ist_admin()));
drop policy if exists "guide_kommentare anlegen" on public.raid_guide_kommentare;
create policy "guide_kommentare anlegen" on public.raid_guide_kommentare for insert to authenticated
  with check (user_id = (select auth.uid()) and ((select public.ist_mitglied()) or (select public.ist_admin())));
drop policy if exists "guide_kommentare loeschen" on public.raid_guide_kommentare;
create policy "guide_kommentare loeschen" on public.raid_guide_kommentare for delete to authenticated
  using ((select public.ist_admin()) or user_id = (select auth.uid()));

revoke all on public.raids, public.raid_anmeldungen, public.raid_guides, public.raid_guide_kommentare from anon, authenticated;
grant select, insert, delete on public.raids, public.raid_anmeldungen, public.raid_guides, public.raid_guide_kommentare to authenticated;
grant update (boss, termin, notiz, slots) on public.raids to authenticated;
grant update (slot) on public.raid_anmeldungen to authenticated;
grant update (boss, video, text) on public.raid_guides to authenticated;
grant all on public.raids, public.raid_anmeldungen, public.raid_guides, public.raid_guide_kommentare to service_role;

-- ===== News (aktivitaet, Update 40): neue Raids, neue/aktualisierte Guides, Guide-Kommentare =====
alter table public.aktivitaet drop constraint if exists aktivitaet_art_check;
alter table public.aktivitaet add constraint aktivitaet_art_check
  check (art in ('build','feedback','video','wunsch','kommentar','raid','guide'));

create or replace function public.akt_log(p_art text, p_aktion text, p_ref text, p_titel text, p_info text)
returns void language plpgsql security definer set search_path = ''
as $$
declare uid uuid := auth.uid();
begin
  if uid is null then return; end if;
  if p_art in ('build','guide') and p_aktion = 'geaendert' and exists (
    select 1 from public.aktivitaet where art = p_art and ref = p_ref and user_id = uid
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

  -- Raids: info = Termin (ISO), die Website zeigt ihn in der Zeitzone des Betrachters
  elsif tg_table_name = 'raids' and tg_op = 'INSERT' then
    perform public.akt_log('raid', 'neu', new.id::text, new.boss, to_char(new.termin at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'));

  elsif tg_table_name = 'raid_guides' then
    if tg_op = 'INSERT' then
      perform public.akt_log('guide', 'neu', new.id::text, new.boss, '');
    elsif tg_op = 'UPDATE' and (new.boss, new.video, new.text) is distinct from (old.boss, old.video, old.text) then
      perform public.akt_log('guide', 'geaendert', new.id::text, new.boss, '');
    end if;

  elsif tg_table_name = 'raid_guide_kommentare' and tg_op = 'INSERT' then
    select g.boss into t from public.raid_guides g where g.id = new.guide_id;
    perform public.akt_log('kommentar', 'neu', 'g' || new.guide_id, coalesce(t, ''), new.text);
  end if;
  return null;
end $$;
revoke execute on function public.akt_trigger() from public, anon, authenticated;

do $$ declare t text; begin
  foreach t in array array['raids','raid_guides','raid_guide_kommentare'] loop
    execute format('drop trigger if exists akt_log on public.%I', t);
    execute format('create trigger akt_log after insert or update or delete on public.%I for each row execute function public.akt_trigger()', t);
  end loop;
end $$;

-- ===== Live (Kanal "live", Update 37) =====
do $$ declare t text; begin
  foreach t in array array['raids','raid_anmeldungen','raid_guides','raid_rollen'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

commit;
