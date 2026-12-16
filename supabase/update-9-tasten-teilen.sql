-- Update 9: Gespeicherte Tastaturbelegungen anderer Mitglieder lesen (nur lesen, Schreiben bleibt beim Eigentümer)
-- Einmal im Supabase SQL Editor ausführen.

create or replace function public.tasten_andere()
returns table (user_id uuid, name text, daten jsonb, geaendert_am timestamptz)
language sql stable security definer set search_path = ''
as $$
  select t.user_id, coalesce(m.discord_name, 'Mitglied'), t.daten, t.geaendert_am
  from public.nutzer_tasten t
  join public.mitglieder m on m.user_id = t.user_id
  where public.ist_mitglied() and t.user_id <> auth.uid()
  order by t.geaendert_am desc
$$;
revoke execute on function public.tasten_andere() from anon, public;
grant execute on function public.tasten_andere() to authenticated;
