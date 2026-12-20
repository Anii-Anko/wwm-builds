-- Update 51: Entwürfe mit anderen teilen (Spalte entwurf_fuer) und Wünsche beim Veröffentlichen von Import-Builds erfüllen.
-- entwurf_fuer = Mitglieder, die einen Entwurf zusätzlich zum Ersteller sehen, bearbeiten und veröffentlichen dürfen.
-- Wird ein Import-Build (quelle = 'import') veröffentlicht, gelten alle offenen Wünsche mit gleichem Martial Path als erfüllt.
-- Einmal im Supabase SQL Editor ausführen.
begin;

alter table public.builds add column if not exists entwurf_fuer uuid[] not null default '{}';

alter policy "builds lesen" on public.builds
  using ((select public.ist_mitglied()) and (not entwurf or owner = (select auth.uid()) or (select auth.uid()) = any(entwurf_fuer)));

alter policy "eigene builds aendern" on public.builds
  using ((owner = (select auth.uid()) or (entwurf and (select auth.uid()) = any(entwurf_fuer))) and (select public.ist_mitglied()))
  with check (owner = (select auth.uid()) or (select auth.uid()) = any(entwurf_fuer));

create or replace function public.wunsch_import_erfuellen() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  update public.build_wuensche set build_id = new.id
   where pfad = new.martial_path and build_id is null;
  return null;
end $$;
revoke execute on function public.wunsch_import_erfuellen() from public, anon, authenticated;
drop trigger if exists builds_wunsch_import on public.builds;
create trigger builds_wunsch_import after update of entwurf on public.builds
  for each row when (old.entwurf and not new.entwurf and new.quelle = 'import')
  execute function public.wunsch_import_erfuellen();

-- Import-Entwürfe aus Where Builds Meet (alle Pfade außer Might) für Hrucz freigeben
update public.builds set entwurf_fuer = '{10a8239b-7b10-4b33-87c3-d349374660f4}'
  where id in ('88081596-bad3-4148-81ec-349528a95511',
    '8c163faf-be49-4864-89a2-87dce6652d4e',
    '1d45518f-9463-4de0-bf43-073957842adc',
    'a194123d-b733-4dc2-8900-3a7fededb329',
    'f440bc61-3b3d-42ff-96ab-0b853a93d9bc',
    '8ab87305-7fc6-4978-8838-005bfe902509',
    'a79c1b89-b4fa-49fd-9a91-1fecc0c6d862',
    '9eadec49-75ea-401e-a556-45f337ffc5c7',
    '1ade0d12-883a-4ee1-aa5f-cc034f01aa4d',
    '00cd65ae-ae49-47a3-bd86-a65e33af5df5',
    '4339c063-fbbd-4187-abda-9c8d985c8eee');
commit;
