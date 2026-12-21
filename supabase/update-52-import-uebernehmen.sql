-- Update 52: Import-Entwürfe gehen beim ersten Speichern/Veröffentlichen durch ein Mitglied in dessen Besitz über.
-- Speichert oder veröffentlicht ein angemeldetes Mitglied einen Import-Build, wird daraus ein normaler Build:
-- quelle = 'user', Autor = Discord-Name, Besitzer = dieses Mitglied. Der bisherige Besitzer und die übrigen
-- Freigaben bleiben in entwurf_fuer, damit das Team den Entwurf weiter sieht. Updates ohne Anmeldung (SQL Editor) ändern nichts.
-- Wünsche: Veröffentlichen eines (auch schon übernommenen) Import-Builds erfüllt weiter offene Wünsche des Pfads
-- (erkannt an quelle = 'import' oder an daten.quelle_url, die nur Import-Builds haben).
-- Einmal im Supabase SQL Editor ausführen.
begin;

create or replace function public.setze_autor() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if tg_op = 'UPDATE' then
    if old.quelle = 'import' and auth.uid() is not null then
      new.quelle = 'user';
      new.autor = coalesce((select discord_name from public.mitglieder where user_id = auth.uid()), old.autor);
      new.owner = auth.uid();
      new.entwurf_fuer = array(select distinct u from unnest(array_append(old.entwurf_fuer, old.owner)) u where u <> auth.uid());
      return new;
    end if;
    new.quelle = old.quelle; new.autor = old.autor; return new;
  end if;
  if auth.uid() is not null then new.quelle = 'user'; end if;
  if new.quelle = 'import' then
    new.autor = 'Import';
  else
    new.autor = coalesce((select discord_name from public.mitglieder where user_id = auth.uid()), new.autor);
  end if;
  return new;
end $$;

drop trigger if exists builds_wunsch_import on public.builds;
create trigger builds_wunsch_import after update of entwurf on public.builds
  for each row when (old.entwurf and not new.entwurf and (old.quelle = 'import' or new.daten ? 'quelle_url'))
  execute function public.wunsch_import_erfuellen();

commit;
