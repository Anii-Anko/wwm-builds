-- Update 32: Pro Person merken, welche Galerie-Videos schon angesehen wurden (Zahl am Menüpunkt Videos, roter Punkt auf neuen Kacheln)
-- Ungesehen = keine Zeile in video_gesehen. Eigene Videos gelten sofort als gesehen (Trigger beim Anlegen).
create table if not exists public.video_gesehen (
  user_id    uuid   not null default auth.uid() references auth.users on delete cascade,
  video_id   bigint not null references public.videos on delete cascade,
  gesehen_am timestamptz not null default now(),
  primary key (user_id, video_id)
);
create index if not exists video_gesehen_video_idx on public.video_gesehen (video_id);
alter table public.video_gesehen enable row level security;

drop policy if exists "video gesehen eigene" on public.video_gesehen;
create policy "video gesehen eigene" on public.video_gesehen for all to authenticated
  using ((user_id = (select auth.uid())) and (select public.ist_mitglied()))
  with check ((user_id = (select auth.uid())) and (select public.ist_mitglied()));

revoke all on public.video_gesehen from anon, authenticated;
grant select, insert, delete on public.video_gesehen to authenticated;
grant all on public.video_gesehen to service_role;

-- Eigenes neues Video gilt für die Person selbst als gesehen
create or replace function public.video_eigenes_gesehen() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  insert into public.video_gesehen (user_id, video_id) values (new.user_id, new.id) on conflict do nothing;
  return new;
end $$;
revoke execute on function public.video_eigenes_gesehen() from public, anon, authenticated;
drop trigger if exists videos_eigenes_gesehen on public.videos;
create trigger videos_eigenes_gesehen after insert on public.videos for each row execute function public.video_eigenes_gesehen();

-- Alle Videos als gesehen markieren
create or replace function public.alle_videos_gesehen() returns void
language sql security invoker set search_path to '' as $$
  insert into public.video_gesehen (user_id, video_id)
  select auth.uid(), v.id from public.videos v on conflict do nothing $$;
revoke all on function public.alle_videos_gesehen() from public, anon;
grant execute on function public.alle_videos_gesehen() to authenticated;

