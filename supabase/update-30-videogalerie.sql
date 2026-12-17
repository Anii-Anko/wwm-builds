-- Update 30: Videogalerie mit Kommentaren
-- Videos werden nur als Link gespeichert (YouTube, Vimeo, Twitch, Streamable oder Videodatei per https), nicht hochgeladen.
-- Lesen: alle Mitglieder. Anlegen: Mitglieder (Autor/Zeit setzt der Server). Ändern: nur eigene. Löschen: eigene oder Admin.
begin;

create table if not exists public.videos (
  id           bigint generated always as identity primary key,
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  autor        text not null default '',
  titel        text not null check (char_length(btrim(titel)) between 1 and 100),
  url          text not null check (url ~* '^https://' and char_length(url) <= 500),
  beschreibung text not null default '' check (char_length(beschreibung) <= 1000),
  build_id     uuid references public.builds on delete set null,
  erstellt_am  timestamptz not null default now()
);
create index if not exists videos_build_idx on public.videos (build_id);
create index if not exists videos_user_idx on public.videos (user_id);

create table if not exists public.video_kommentare (
  id          bigint generated always as identity primary key,
  video_id    bigint not null references public.videos on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  autor       text not null default '',
  text        text not null check (char_length(btrim(text)) between 1 and 1000),
  erstellt_am timestamptz not null default now()
);
create index if not exists video_kommentare_video_idx on public.video_kommentare (video_id);
create index if not exists video_kommentare_user_idx on public.video_kommentare (user_id);

-- Autor (Discord-Name), Nutzer und Zeit setzt der Server; beim Ändern bleiben sie unverändert
create or replace function public.galerie_setzen() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if tg_op = 'INSERT' then
    new.user_id = auth.uid();
    new.autor = coalesce((select discord_name from public.mitglieder where user_id = auth.uid()), '');
    new.erstellt_am = now();
  else
    new.user_id = old.user_id; new.autor = old.autor; new.erstellt_am = old.erstellt_am;
  end if;
  return new;
end $$;
revoke execute on function public.galerie_setzen() from public, anon, authenticated;

drop trigger if exists videos_setzen on public.videos;
create trigger videos_setzen before insert or update on public.videos for each row execute function public.galerie_setzen();
drop trigger if exists video_kommentare_setzen on public.video_kommentare;
create trigger video_kommentare_setzen before insert or update on public.video_kommentare for each row execute function public.galerie_setzen();

alter table public.videos enable row level security;
alter table public.video_kommentare enable row level security;

drop policy if exists "videos lesen" on public.videos;
create policy "videos lesen" on public.videos for select to authenticated
  using ((select public.ist_mitglied()) or (select public.ist_admin()));
drop policy if exists "videos anlegen" on public.videos;
create policy "videos anlegen" on public.videos for insert to authenticated
  with check ((user_id = (select auth.uid())) and (select public.ist_mitglied()));
drop policy if exists "videos aendern" on public.videos;
create policy "videos aendern" on public.videos for update to authenticated
  using ((user_id = (select auth.uid())) and (select public.ist_mitglied()))
  with check (user_id = (select auth.uid()));
drop policy if exists "videos loeschen" on public.videos;
create policy "videos loeschen" on public.videos for delete to authenticated
  using ((select public.ist_admin()) or ((user_id = (select auth.uid())) and (select public.ist_mitglied())));

drop policy if exists "kommentare lesen" on public.video_kommentare;
create policy "kommentare lesen" on public.video_kommentare for select to authenticated
  using ((select public.ist_mitglied()) or (select public.ist_admin()));
drop policy if exists "kommentare anlegen" on public.video_kommentare;
create policy "kommentare anlegen" on public.video_kommentare for insert to authenticated
  with check ((user_id = (select auth.uid())) and (select public.ist_mitglied()));
drop policy if exists "kommentare loeschen" on public.video_kommentare;
create policy "kommentare loeschen" on public.video_kommentare for delete to authenticated
  using ((select public.ist_admin()) or ((user_id = (select auth.uid())) and (select public.ist_mitglied())));

revoke all on public.videos, public.video_kommentare from anon, authenticated;
grant select, insert, delete on public.videos, public.video_kommentare to authenticated;
grant update (titel, url, beschreibung, build_id) on public.videos to authenticated;
grant all on public.videos, public.video_kommentare to service_role;

commit;
