-- Update 36: Herzchen für Build-Wünsche (wie Feedback-Likes, Update 8): Mitglieder markieren, dass sie einen Wunsch auch wollen.
-- Ein Herz pro Person und Wunsch, nicht für eigene Wünsche. Entfernen: nur das eigene Herz.
begin;

create table if not exists public.build_wunsch_herzen (
  wunsch_id   bigint not null references public.build_wuensche on delete cascade,
  user_id     uuid   not null default auth.uid() references auth.users on delete cascade,
  erstellt_am timestamptz not null default now(),
  primary key (wunsch_id, user_id)
);
create index if not exists build_wunsch_herzen_user_idx on public.build_wunsch_herzen (user_id);

alter table public.build_wunsch_herzen enable row level security;

drop policy if exists "wunsch herzen lesen" on public.build_wunsch_herzen;
create policy "wunsch herzen lesen" on public.build_wunsch_herzen for select to authenticated
  using ((select public.ist_mitglied()) or (select public.ist_admin()));

drop policy if exists "wunsch herzen setzen" on public.build_wunsch_herzen;
create policy "wunsch herzen setzen" on public.build_wunsch_herzen for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and ((select public.ist_mitglied()) or (select public.ist_admin()))
    and not exists (select 1 from public.build_wuensche w where w.id = wunsch_id and w.user_id = (select auth.uid()))
  );

drop policy if exists "wunsch herzen entfernen" on public.build_wunsch_herzen;
create policy "wunsch herzen entfernen" on public.build_wunsch_herzen for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.build_wunsch_herzen from anon, authenticated;
grant select, insert, delete on public.build_wunsch_herzen to authenticated;
grant all on public.build_wunsch_herzen to service_role;

commit;
