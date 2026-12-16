-- Update 26: Cheatsheet nur noch für angemeldete Gildenmitglieder
-- Einmal im Supabase SQL Editor ausführen.
--
-- Die öffentliche Funktion build_cheatsheet(token) aus Update 25 war der einzige Zugriff ohne Login.
-- Sie wird entfernt. Alte Links #s/<token> leiten die Website nur noch für angemeldete Mitglieder
-- auf das Cheatsheet weiter (Tabelle build_freigaben ist nur für Mitglieder lesbar).

revoke execute on function public.build_cheatsheet(text) from public, anon, authenticated;
drop function if exists public.build_cheatsheet(text);

-- Kontrolle: muss 0 Zeilen liefern
select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname = 'build_cheatsheet';
