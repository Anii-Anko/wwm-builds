-- Update 48: Raids ohne Kandidaten. Jedes Mitglied trägt sich mit Rolle und Path direkt auf einen freien Platz ein (wer zuerst kommt).
-- Planer nehmen Leute wieder raus (Zeile löschen). Anmeldungen ohne Platz gibt es nicht mehr.
begin;

delete from public.raid_anmeldungen where slot is null;

-- Platz ist Pflicht und darf von allen beim Eintragen gesetzt werden (bisher nur Planer)
create or replace function public.raid_setzen() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'raid_anmeldungen' then
    if tg_op = 'INSERT' then
      new.name = coalesce((select discord_name from public.mitglieder where user_id = new.user_id), '');
      new.erstellt_am = now();
    else
      new.user_id = old.user_id; new.raid_id = old.raid_id; new.rolle = old.rolle; new.name = old.name; new.erstellt_am = old.erstellt_am;
    end if;
    if new.slot is not null and coalesce((select r.slots -> new.slot ->> 'r' from public.raids r where r.id = new.raid_id), '') <> new.rolle then
      raise exception 'Platz passt nicht zur Rolle';
    end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.user_id = auth.uid();
    new.autor = coalesce((select discord_name from public.mitglieder where user_id = auth.uid()), 'Admin');
    new.erstellt_am = now();
  else
    new.user_id = old.user_id; new.autor = old.autor; new.erstellt_am = old.erstellt_am;
  end if;
  if tg_table_name = 'raid_guides' then new.geaendert_am = now(); end if;
  return new;
end $$;
revoke execute on function public.raid_setzen() from public, anon, authenticated;

-- Fällt ein Platz beim Ändern eines Raids weg, wird die Anmeldung gelöscht statt zum Kandidaten
create or replace function public.raid_slots_pruefen() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.slots is distinct from old.slots then
    delete from public.raid_anmeldungen a
    where a.raid_id = new.id and (a.slot is null or coalesce(new.slots -> a.slot ->> 'r', '') <> a.rolle);
  end if;
  return null;
end $$;
revoke execute on function public.raid_slots_pruefen() from public, anon, authenticated;

commit;
