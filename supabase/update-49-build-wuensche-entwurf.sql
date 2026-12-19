-- Update 49: Build-Wünsche mit Entwurf verknüpfen. Reserviert (Update 42) heißt „Claimed by X“;
-- legt X aus dem Wunsch einen Entwurf an (builds.entwurf, Update 43), wird er hier verknüpft und der Wunsch zeigt „X is building“.
-- Wird der Entwurf gelöscht, fällt die Verknüpfung weg (wieder nur reserviert). Beim Veröffentlichen erfüllt die Seite den Wunsch (build_id).
begin;

alter table public.build_wuensche add column if not exists claim_build uuid references public.builds on delete set null;
create index if not exists build_wuensche_claim_build_idx on public.build_wuensche (claim_build);

-- Entwurf zum Wunsch merken: reserviert den Wunsch dabei für den Aufrufer (falls frei). Nur eigene Builds.
create or replace function public.wunsch_entwurf(p_id bigint, p_build uuid)
returns public.build_wuensche
language plpgsql security definer set search_path to '' as $$
declare w public.build_wuensche; uid uuid := auth.uid();
begin
  if uid is null or not (public.ist_mitglied() or public.ist_admin()) then
    raise exception 'Nur für Mitglieder';
  end if;
  if not exists (select 1 from public.builds b where b.id = p_build and b.owner = uid) then
    raise exception 'Nur eigene Builds';
  end if;
  select * into w from public.build_wuensche where id = p_id for update;
  if not found then raise exception 'Wunsch nicht gefunden'; end if;
  if w.build_id is not null then raise exception 'Wunsch ist schon erfüllt'; end if;
  if w.claim_user is not null and w.claim_user <> uid then
    raise exception 'Schon reserviert von %', coalesce(w.claim_name, '?');
  end if;
  update public.build_wuensche
     set claim_user  = uid,
         claim_name  = coalesce(w.claim_name, (select discord_name from public.mitglieder where user_id = uid), ''),
         claim_am    = coalesce(w.claim_am, now()),
         claim_build = p_build
   where id = p_id returning * into w;
  return w;
end $$;
revoke execute on function public.wunsch_entwurf(bigint, uuid) from public, anon;
grant execute on function public.wunsch_entwurf(bigint, uuid) to authenticated;

-- Freigeben entfernt auch die Entwurf-Verknüpfung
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
       set claim_user = uid,
           claim_name = coalesce((select discord_name from public.mitglieder where user_id = uid), ''),
           claim_am   = now()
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

commit;
