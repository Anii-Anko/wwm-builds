-- update-7: Stats nicht mehr pro Ausrüstung, sondern eine gemeinsame, geordnete Liste.
-- Altes Format: daten.stats = {waffe:[...], schmuck:[...], ruestung:[...], bogen:[...], nicht:[...]} (oder ein Array)
-- Neues Format: daten.stats = {liste:[...], nicht:[...]}  (Attunement bleibt in daten.roll)
-- Zusammenführen ohne Duplikate, Reihenfolge Weapon, Accessory, Armor (, Bogen).
-- Die Seite liest beide Formate, die Migration ist also gefahrlos und mehrfach ausführbar.

update builds b
set daten = jsonb_set(b.daten, '{stats}', jsonb_build_object(
  'liste', coalesce((
    select jsonb_agg(v order by pos) from (
      select v, min(g * 1000 + o) as pos
      from unnest(array['waffe','schmuck','ruestung','bogen']) with ordinality as k(name, g),
           jsonb_array_elements_text(
             case when jsonb_typeof(b.daten->'stats'->k.name) = 'array'
                  then b.daten->'stats'->k.name else '[]'::jsonb end
           ) with ordinality as e(v, o)
      where v <> ''
      group by v
    ) x), '[]'::jsonb),
  'nicht', case when jsonb_typeof(b.daten->'stats'->'nicht') = 'array'
                then b.daten->'stats'->'nicht' else '[]'::jsonb end
))
where jsonb_typeof(b.daten->'stats') = 'object'
  and not (b.daten->'stats' ? 'liste');

-- Sehr alte Builds mit stats als Array
update builds
set daten = jsonb_set(daten, '{stats}', jsonb_build_object('liste', daten->'stats', 'nicht', '[]'::jsonb))
where jsonb_typeof(daten->'stats') = 'array';

-- Kontrolle
select titel, daten->'stats' as stats from builds order by titel;
