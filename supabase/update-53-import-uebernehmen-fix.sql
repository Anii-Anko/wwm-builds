-- Update 53: Fix zu Update 52. setze_geaendert hielt den Besitzer immer fest (new.owner = old.owner),
-- dadurch scheiterte die Übernahme eines Import-Entwurfs durch ein freigegebenes Mitglied an RLS
-- ("new row violates row-level security policy"). Bei der Übernahme (quelle import -> user) darf der Besitzer jetzt wechseln.
-- Einmal im Supabase SQL Editor ausführen.
create or replace function public.setze_geaendert() returns trigger
language plpgsql set search_path to '' as $$
begin
  new.geaendert_am = now();
  if not (old.quelle = 'import' and new.quelle = 'user' and new.owner = auth.uid()) then new.owner = old.owner; end if;
  new.erstellt_am = case when old.entwurf and not new.entwurf then now() else old.erstellt_am end;
  return new;
end $$;
