-- Update 50: Vorhandene Entwürfe automatisch mit reservierten Wünschen verknüpfen (claim_build, Update 49).
-- Gleiche Person + gleicher Martial Path: Ein Entwurf (builds.entwurf) gehört dann zum reservierten, offenen Wunsch.
-- Greift beim Speichern eines Entwurfs (Trigger), beim Reservieren (wunsch_claimen) und einmalig für den Bestand.
begin;

-- Beim Speichern eines Entwurfs: offenen, vom Ersteller reservierten Wunsch mit gleichem Path ohne Entwurf verknüpfen
create or replace function public.wunsch_entwurf_auto() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if new.entwurf and new.owner is not null
     and not exists (select 1 from public.build_wuensche y where y.claim_build = new.id) then
    update public.build_wuensche w set claim_build = new.id
     where w.id = (select x.id from public.build_wuensche x
                    where x.claim_user = new.owner and x.build_id is null and x.claim_build is null
                      and x.pfad = new.martial_path
                    order by x.claim_am nulls last limit 1);
  end if;
  return null;
end $$;
revoke execute on function public.wunsch_entwurf_auto() from public, anon, authenticated;
drop trigger if exists builds_wunsch_entwurf on public.builds;
create trigger builds_wunsch_entwurf after insert or update of entwurf, martial_path on public.builds
for each row execute function public.wunsch_entwurf_auto();

-- Reservieren: neuesten eigenen Entwurf mit gleichem Path verknüpfen (falls nicht schon an einem anderen Wunsch)
create or replace function public.wunsch_claimen(p_id bigint, p_an boolean)
returns public.build_wuensche
language plpgsql security definer set search_path to '' as $$
declare w public.build_wuensche; uid uuid := auth.uid();
begin
  if uid is null or not (public.ist_mitglied() or public.ist_admin()) then
    raise exception 'Nur für Mitglieder';
  end if;
  select * into w from public.build_wuensche where id = p_id for update;
  if not found then raise exception 'Wunsch nicht gefunden'; end if;

  if p_an then
    if w.build_id is not null then raise exception 'Wunsch ist schon erfüllt'; end if;
    if w.claim_user is not null and w.claim_user <> uid then
      raise exception 'Schon reserviert von %', coalesce(w.claim_name, '?');
    end if;
    update public.build_wuensche
       set claim_user  = uid,
           claim_name  = coalesce((select discord_name from public.mitglieder where user_id = uid), ''),
           claim_am    = now(),
           claim_build = coalesce(w.claim_build,
             (select b.id from public.builds b
               where b.owner = uid and b.entwurf and b.martial_path = w.pfad
                 and not exists (select 1 from public.build_wuensche y where y.claim_build = b.id)
               order by b.geaendert_am desc limit 1))
     where id = p_id returning * into w;
  else
    if w.claim_user is not null and w.claim_user <> uid and not public.ist_admin() then
      raise exception 'Nur die eigene Reservierung kann freigegeben werden';
    end if;
    update public.build_wuensche set claim_user = null, claim_name = null, claim_am = null, claim_build = null
     where id = p_id returning * into w;
  end if;
  return w;
end $$;

-- Bestand: reservierte Wünsche ohne Entwurf mit passendem Entwurf verknüpfen
update public.build_wuensche w set claim_build = (
  select b.id from public.builds b
   where b.owner = w.claim_user and b.entwurf and b.martial_path = w.pfad
     and not exists (select 1 from public.build_wuensche y where y.claim_build = b.id)
   order by b.geaendert_am desc limit 1)
 where w.claim_user is not null and w.build_id is null and w.claim_build is null
   and exists (select 1 from public.builds b where b.owner = w.claim_user and b.entwurf and b.martial_path = w.pfad);

commit;
