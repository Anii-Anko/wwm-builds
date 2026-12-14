-- Update 12: Admins dürfen Feedback-Tickets löschen
-- Einmal im Supabase SQL Editor ausführen.
-- Likes werden automatisch mitgelöscht (feedback_likes: on delete cascade).

drop policy if exists "feedback loeschen" on public.feedback;
create policy "feedback loeschen" on public.feedback for delete to authenticated
  using (public.ist_admin());

grant delete on public.feedback to authenticated;

-- Nastja als Admin eintragen (falls noch nicht), anhand des Discord-Namens
insert into public.admins (user_id)
select user_id from public.mitglieder where discord_name ilike '%nastja%'
on conflict do nothing;

-- Kontrolle: aktuelle Admins
select m.discord_name from public.admins a join public.mitglieder m using (user_id);
