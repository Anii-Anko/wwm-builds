-- Update 54: Bearbeitungssperre für Builds + Übernahme von Import-Entwürfen exklusiv.
-- 1) Öffnet jemand einen Build zum Bearbeiten, sperrt die Seite ihn für 5 Minuten (verlängert sich, solange das Formular offen ist).
--    Andere sehen dann „<Name> bearbeitet diesen Build gerade“ und können nicht speichern.
-- 2) Übernimmt ein Mitglied einen Import-Entwurf (erstes Speichern/Veröffentlichen), gehört er nur noch ihm:
--    die Freigaben (entwurf_fuer) werden geleert, andere können ihn nicht mehr bearbeiten.
-- Einmal im Supabase SQL Editor ausführen.
begin;

create table if not exists public.build_sperren (
  build_id uuid primary key references public.builds(id) on delete cascade,
  user_id uuid not null,
  bis timestamptz not null
);
alter table public.build_sperren enable row level security;
revoke all on public.build_sperren from anon, authenticated;

-- Sperre holen/verlängern (frei = false) oder freigeben (frei = true). Gibt den Namen zurück, wenn jemand anderes den Build gerade bearbeitet, sonst null.
create or replace function public.build_sperren(p_id uuid, p_frei boolean default false) returns text
language plpgsql security definer set search_path to '' as $$
declare v_uid uuid := auth.uid(); v_s public.build_sperren;
begin
  if v_uid is null or not public.ist_mitglied() then return null; end if;
  if p_frei then delete from public.build_sperren where build_id = p_id and user_id = v_uid; return null; end if;
  select * into v_s from public.build_sperren where build_id = p_id;
  if found and v_s.user_id <> v_uid and v_s.bis > now() then
    return coalesce((select discord_name from public.mitglieder where user_id = v_s.user_id), 'Jemand');
  end if;
  insert into public.build_sperren(build_id, user_id, bis) values (p_id, v_uid, now() + interval '5 minutes')
    on conflict (build_id) do update set user_id = excluded.user_id, bis = excluded.bis;
  return null;
end $$;
revoke execute on function public.build_sperren(uuid, boolean) from public, anon;
grant execute on function public.build_sperren(uuid, boolean) to authenticated;

-- Speichern blockieren, solange jemand anderes den Build gesperrt hat (nur für angemeldete Nutzer, nicht im SQL Editor)
create or replace function public.build_sperre_pruefen() returns trigger
language plpgsql security definer set search_path to '' as $$
declare v_n text;
begin
  if auth.uid() is null then return new; end if;
  select coalesce(m.discord_name, 'Jemand') into v_n from public.build_sperren s left join public.mitglieder m on m.user_id = s.user_id
   where s.build_id = old.id and s.user_id <> auth.uid() and s.bis > now();
  if found then raise exception 'build_gesperrt:%', v_n using errcode = 'P0001'; end if;
  return new;
end $$;
revoke execute on function public.build_sperre_pruefen() from public, anon, authenticated;
drop trigger if exists builds_sperre on public.builds;
create trigger builds_sperre before update on public.builds for each row execute function public.build_sperre_pruefen();

-- Übernahme eines Import-Entwurfs: Freigaben leeren (statt bisherigen Besitzer einzutragen)
create or replace function public.setze_autor() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if tg_op = 'UPDATE' then
    if old.quelle = 'import' and auth.uid() is not null then
      new.quelle = 'user';
      new.autor = coalesce((select discord_name from public.mitglieder where user_id = auth.uid()), old.autor);
      new.owner = auth.uid();
      new.entwurf_fuer = '{}';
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

-- Bereits übernommene Import-Entwürfe (z. B. Draught von Hrucz) ebenfalls nur noch für den neuen Besitzer
update public.builds set entwurf_fuer = '{}' where quelle = 'user' and daten ? 'quelle_url' and entwurf_fuer <> '{}';

commit;
