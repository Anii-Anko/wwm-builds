-- Update 8: Feedback-Einträge liken (ein Like pro Person und Eintrag, eigene nicht)
-- Einmal im Supabase SQL Editor ausführen.

create table if not exists public.feedback_likes (
  feedback_id bigint not null references public.feedback on delete cascade,
  user_id     uuid   not null default auth.uid() references auth.users on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (feedback_id, user_id)
);
alter table public.feedback_likes enable row level security;

drop policy if exists "likes lesen" on public.feedback_likes;
create policy "likes lesen" on public.feedback_likes for select to authenticated
  using (public.ist_mitglied() or public.ist_admin());

drop policy if exists "likes setzen" on public.feedback_likes;
create policy "likes setzen" on public.feedback_likes for insert to authenticated
  with check (
    user_id = auth.uid() and public.ist_mitglied()
    and not exists (select 1 from public.feedback f where f.id = feedback_id and f.user_id = auth.uid())
  );

drop policy if exists "likes entfernen" on public.feedback_likes;
create policy "likes entfernen" on public.feedback_likes for delete to authenticated
  using (user_id = auth.uid());

revoke all on public.feedback_likes from anon;
grant select, insert, delete on public.feedback_likes to authenticated;
grant all on public.feedback_likes to service_role;
