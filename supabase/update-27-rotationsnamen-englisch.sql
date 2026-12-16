-- Update 27: Rotationsnamen der Import-Builds englisch (Spielbegriffe immer englisch)
-- Einmal im Supabase SQL Editor ausführen. Ändert nur Builds mit quelle = 'import'. Harmlos, falls schon erledigt: dann werden 0 Namen geändert.

update public.builds b
set daten = jsonb_set(b.daten, '{rot}', (
  select jsonb_agg(
    case r->>'name'
      when 'Blutungs-Burst'      then jsonb_set(r, '{name}', '"Bleed Burst"')
      when 'Seilpfeil → Schirm'  then jsonb_set(r, '{name}', '"Rope Dart → Umbrella"')
      when 'Burning-Heart-Burst' then jsonb_set(r, '{name}', '"Burning Heart Burst"')
      when 'Vagrant-Sword-Loop'  then jsonb_set(r, '{name}', '"Vagrant Sword Loop"')
      else r
    end order by i)
  from jsonb_array_elements(b.daten->'rot') with ordinality as x(r, i)
))
where b.quelle = 'import'
  and jsonb_typeof(b.daten->'rot') = 'array'
  and jsonb_array_length(b.daten->'rot') > 0
returning b.titel, (select jsonb_agg(r->>'name') from jsonb_array_elements(b.daten->'rot') r) as rotationen;
