-- Update 29: Zugriffsregeln schneller (auth.uid() und ist_mitglied() einmal je Abfrage statt je Zeile) und interne Funktionen abschließen
-- Supabase-Hinweise "auth_rls_initplan" und "security definer function executable". Inhaltlich ändern sich die Regeln nicht.
begin;
alter policy "sterne eigene" on public.build_sterne using ((user_id = (select auth.uid())) and (select public.ist_mitglied())) with check ((user_id = (select auth.uid())) and (select public.ist_mitglied()));
alter policy "builds anlegen" on public.builds with check ((owner = (select auth.uid())) and (select public.ist_mitglied()));
alter policy "builds lesen" on public.builds using ((select public.ist_mitglied()));
alter policy "eigene builds aendern" on public.builds using ((owner = (select auth.uid())) and (select public.ist_mitglied())) with check (owner = (select auth.uid()));
alter policy "eigene builds loeschen" on public.builds using ((owner = (select auth.uid())) and (select public.ist_mitglied()));
alter policy "freigaben lesen" on public.build_freigaben using ((select public.ist_mitglied()));
alter policy "feedback anlegen" on public.feedback with check ((select public.ist_mitglied()));
alter policy "feedback lesen" on public.feedback using ((select public.ist_mitglied()) or (select public.ist_admin()));
alter policy "feedback loeschen" on public.feedback using ((select public.ist_admin()) or ((user_id = (select auth.uid())) and (select public.ist_mitglied())));
alter policy "feedback status" on public.feedback using ((select public.ist_admin())) with check ((select public.ist_admin()));
alter policy "likes entfernen" on public.feedback_likes using (user_id = (select auth.uid()));
alter policy "likes lesen" on public.feedback_likes using ((select public.ist_mitglied()) or (select public.ist_admin()));
alter policy "likes setzen" on public.feedback_likes with check ((user_id = (select auth.uid())) and (select public.ist_mitglied()) and not exists (select 1 from public.feedback f where f.id = feedback_likes.feedback_id and f.user_id = (select auth.uid())));
alter policy "icons lesen" on public.icons using ((select public.ist_mitglied()));
alter policy "eigenen status lesen" on public.mitglieder using (user_id = (select auth.uid()));
alter policy "tasten eigene" on public.nutzer_tasten using ((user_id = (select auth.uid())) and (select public.ist_mitglied())) with check ((user_id = (select auth.uid())) and (select public.ist_mitglied()));
alter policy "rotationen eigene" on public.rotationen using ((owner = (select auth.uid())) and (select public.ist_mitglied())) with check ((owner = (select auth.uid())) and (select public.ist_mitglied()));
-- Trigger-/Event-Trigger-Funktionen: nicht per API aufrufbar (Trigger laufen weiter, EXECUTE wird beim Auslösen nicht geprüft)
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
revoke execute on function public.setze_autor() from public, anon, authenticated;
revoke execute on function public.feedback_setzen() from public, anon, authenticated;
commit;
