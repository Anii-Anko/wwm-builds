-- Update 25: Build-Cheatsheet per Link teilen (ohne Login lesbar)
-- Einmal im Supabase SQL Editor ausführen.
--
-- Sicherheit:
-- * Pro Build höchstens ein zufälliges Token (32 Hex-Zeichen = 122 Bit Zufall, nicht erratbar).
-- * Anlegen, Erneuern und Widerrufen nur per RPC build_teilen: Mitglied UND (eigener Build oder Admin).
-- * Die Tabelle selbst ist für niemanden direkt schreibbar; Mitglieder dürfen sie nur lesen (Link kopieren).
-- * Ohne Login gibt es genau eine Funktion: build_cheatsheet(token). Sie liefert read-only nur die Felder
--   für das Cheatsheet DIESES Builds (Titel, Path, Patch, Autor-Anzeigename, Waffen, Sets, Inner Ways,
--   Mystic Skills, Stats, Rotationen) plus die Icons genau dieses Builds. Keine Mailadressen, keine
--   owner-ID, keine Erklärungstexte, keine anderen Builds. Falsches/gelöschtes Token -> null.

create table if not exists public.build_freigaben (
  build_id     uuid primary key references public.builds on delete cascade,
  token        text not null unique check (token ~ '^[0-9a-f]{32}$'),
  erstellt_von uuid references auth.users on delete set null,
  erstellt_am  timestamptz not null default now()
);
alter table public.build_freigaben enable row level security;

drop policy if exists "freigaben lesen" on public.build_freigaben;
create policy "freigaben lesen" on public.build_freigaben for select to authenticated
  using (public.ist_mitglied());

revoke all on public.build_freigaben from anon, authenticated;
grant select on public.build_freigaben to authenticated;
grant all on public.build_freigaben to service_role;

-- Teilen an ('an' = vorhandenes Token oder neues), neues Token ('neu', alter Link wird ungültig), aus ('aus')
create or replace function public.build_teilen(p_build uuid, p_aktion text default 'an')
returns text language plpgsql volatile security definer set search_path = ''
as $$
declare v text;
begin
  if p_aktion not in ('an','neu','aus') then raise exception 'unbekannte Aktion' using errcode = '22023'; end if;
  if not public.ist_mitglied() or not exists (
    select 1 from public.builds b
    where b.id = p_build and ((b.owner = auth.uid() and b.quelle = 'user') or public.ist_admin())
  ) then raise exception 'nicht erlaubt' using errcode = '42501'; end if;

  if p_aktion = 'aus' then
    delete from public.build_freigaben where build_id = p_build;
    return null;
  end if;
  if p_aktion = 'an' then
    select f.token into v from public.build_freigaben f where f.build_id = p_build;
    if v is not null then return v; end if;
  end if;
  v := replace(gen_random_uuid()::text, '-', '');
  insert into public.build_freigaben (build_id, token, erstellt_von) values (p_build, v, auth.uid())
  on conflict (build_id) do update set token = excluded.token, erstellt_von = excluded.erstellt_von, erstellt_am = now();
  return v;
end $$;

revoke execute on function public.build_teilen(uuid, text) from public, anon;
grant execute on function public.build_teilen(uuid, text) to authenticated;

-- Öffentlich (auch ohne Login): Cheatsheet-Daten zu einem Token, nur lesen
create or replace function public.build_cheatsheet(p_token text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare b public.builds; d jsonb; ws text[]; ks text[]; rot jsonb; ico jsonb;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{32}$' then return null; end if;
  select x.* into b from public.builds x join public.build_freigaben f on f.build_id = x.id where f.token = p_token;
  if not found then return null; end if;
  d := coalesce(b.daten, '{}'::jsonb);

  -- Rotationen nur mit Name + Schritten
  select coalesce(jsonb_agg(jsonb_build_object('name', r->'name', 's', r->'s')), '[]'::jsonb) into rot
  from jsonb_array_elements(case when jsonb_typeof(d->'rot') = 'array' then d->'rot' else '[]'::jsonb end) r
  where jsonb_typeof(r) = 'object';

  -- Icons nur für diesen Build
  select coalesce(array_agg(w), '{}') into ws
  from jsonb_array_elements_text(case when jsonb_typeof(d->'waffen') = 'array' then d->'waffen' else '[]'::jsonb end) w
  where w <> '';
  ks := array['path:' || split_part(b.martial_path, ' - ', 1), 'path:' || b.martial_path]
     || (select coalesce(array_agg('ma:' || w), '{}') from unnest(ws) w)
     || (select coalesce(array_agg(k || ':' || (s->>n)), '{}')
           from (values ('iw'), ('ms')) t(k),
                jsonb_array_elements(case when jsonb_typeof(d->k) = 'array' then d->k else '[]'::jsonb end) s,
                (values ('name'), ('alt')) u(n)
          where jsonb_typeof(s) = 'object' and coalesce(s->>n, '') <> '')
     || (select coalesce(array_agg('set:' || nm), '{}')
           from (select coalesce(case s->>'name'
                   when 'Flawless Defense' then 'Flawless Guardian' when 'Jade Embrace' then 'Jadeclasp'
                   when 'Obsidian Armor' then 'Ebonward' when 'Agile Steps' then 'Ripple Step'
                   else s->>'name' end, s #>> '{}') nm
                 from jsonb_array_elements(case when jsonb_typeof(d->'sets') = 'array' then d->'sets'
                   when jsonb_typeof(d->'gear') = 'array' then d->'gear' else '[]'::jsonb end) s) z
          where nm is not null and nm <> '');
  select coalesce(jsonb_object_agg(i.key, i.data), '{}'::jsonb) into ico
  from public.icons i
  where i.key = any(ks)
     or i.key like 'path:%'  -- Martial-Path-Abzeichen (auch gemischte Paths), nur Spielsymbole
     or (i.key like 'wsk:%' and split_part(i.key, ':', 2) = any(ws)
         and split_part(i.key, ':', 3) in ('light','heavy','martial','special','dual'));

  return jsonb_build_object(
    'titel', b.titel,
    'martial_path', b.martial_path,
    'patch', b.patch,
    'tags', to_jsonb(b.tags),
    'quelle', b.quelle,
    'autor', case when b.quelle = 'user' then b.autor else null end,
    'geaendert_am', b.geaendert_am,
    'daten', jsonb_build_object(
      'waffen', coalesce(d->'waffen', '[]'::jsonb),
      'iw', coalesce(d->'iw', '[]'::jsonb),
      'ms', coalesce(d->'ms', '[]'::jsonb),
      'sets', coalesce(d->'sets', '[]'::jsonb),
      'gear', coalesce(d->'gear', '[]'::jsonb),
      'stats', coalesce(d->'stats', '{}'::jsonb),
      'roll', coalesce(d->'roll', '{}'::jsonb),
      'rot', rot),
    'icons', ico);
end $$;

revoke execute on function public.build_cheatsheet(text) from public;
grant execute on function public.build_cheatsheet(text) to anon, authenticated;

-- Kontrolle
select tablename, policyname, cmd from pg_policies where tablename = 'build_freigaben';
