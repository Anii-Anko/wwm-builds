-- Update 6: Alle Mitglieder sehen alle Feedback-Einträge
-- Einmal im Supabase SQL Editor ausführen.
-- Eintragen bleibt für Mitglieder, Status ändern bleibt nur für Admins.

drop policy if exists "feedback lesen" on public.feedback;
create policy "feedback lesen" on public.feedback for select to authenticated
  using (public.ist_mitglied() or public.ist_admin());
