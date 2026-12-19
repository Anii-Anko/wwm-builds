-- Update 44: Raid-Rollen mit Martial Path. Jedes Mitglied kann mehrere Einträge angeben, z. B. Tank mit einem Path und DPS mit zwei Paths.
-- eintraege: [{"r":"tank|heal|dps","p":"<Martial Path>"}, …], höchstens 12. rollen (Update 41) bleibt die Liste der Rollen daraus, die Website hält beides gleich.
begin;

alter table public.raid_rollen add column if not exists eintraege jsonb not null default '[]';
alter table public.raid_rollen drop constraint if exists raid_rollen_eintraege_check;
alter table public.raid_rollen add constraint raid_rollen_eintraege_check
  check (jsonb_typeof(eintraege) = 'array' and jsonb_array_length(eintraege) <= 12);

-- Bisherige Rollen ohne Path übernehmen
update public.raid_rollen
set eintraege = (select coalesce(jsonb_agg(jsonb_build_object('r', r, 'p', '')), '[]') from unnest(rollen) r)
where eintraege = '[]' and cardinality(rollen) > 0;

grant update (eintraege) on public.raid_rollen to authenticated;

commit;
