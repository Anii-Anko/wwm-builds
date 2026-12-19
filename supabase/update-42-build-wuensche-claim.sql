-- Update 42: Build-Wünsche reservieren („Ich baue das“). Ein Mitglied markiert einen offenen Wunsch für sich,
-- damit andere sehen, dass jemand den Build schon plant. Erfüllen (build_id, Update 35) bleibt für alle möglich.
-- Reservieren/Freigeben nur über die Funktion wunsch_claimen: reservieren, wenn der Wunsch offen und frei ist;
-- freigeben die eigene Reservierung, Admins jede. Name und Zeit setzt der Server.
begin;

alter table public.build_wuensche add column if not exists claim_user uuid references auth.users on delete set null;
alter table public.build_wuensche add column if not exists claim_name text;
alter table public.build_wuensche add column if not exists claim_am   timestamptz;
create index if not exists build_wuensche_claim_idx on public.build_wuensche (claim_user);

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
    update public.build_wuensche set claim_user = null, claim_name = null, claim_am = null
     where id = p_id returning * into w;
  end if;
  return w;
end $$;
revoke execute on function public.wunsch_claimen(bigint, boolean) from public, anon;
grant execute on function public.wunsch_claimen(bigint, boolean) to authenticated;

commit;
