-- Update 45: Beim Eintragen in einen Raid wählt man Rolle und Martial Path (Spalte pfad). Builds an den Plätzen gibt es nicht mehr,
-- vorhandene Build-Angaben in raids.slots werden entfernt (nur noch {"r": Rolle}).
begin;

alter table public.raid_anmeldungen add column if not exists pfad text not null default '';
alter table public.raid_anmeldungen drop constraint if exists raid_anmeldungen_pfad_check;
alter table public.raid_anmeldungen add constraint raid_anmeldungen_pfad_check check (char_length(pfad) <= 60);

update public.raids
set slots = (select jsonb_agg(jsonb_build_object('r', s->>'r') order by i) from jsonb_array_elements(slots) with ordinality as t(s, i))
where exists (select 1 from jsonb_array_elements(slots) s where s ? 'b');

commit;
