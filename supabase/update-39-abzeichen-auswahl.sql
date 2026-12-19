-- Update 39: Angezeigtes Abzeichen auswählbar. Jedes Mitglied kann eins seiner verdienten Abzeichen wählen,
-- das klein neben seinem Namen steht (leer = automatisch das wichtigste). Ob es verdient ist, prüft die Website.
begin;

alter table public.mitglieder add column if not exists abzeichen text;

-- Nur das eigene Abzeichen setzen (null = automatisch). Kurzer Schlüssel aus der Website (z. B. b10, wu, fb).
create or replace function public.abzeichen_setzen(k text)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if k is not null and k !~ '^[a-z0-9]{1,12}$' then
    raise exception 'Ungültiges Abzeichen';
  end if;
  update public.mitglieder set abzeichen = k where user_id = (select auth.uid());
end
$$;

revoke all on function public.abzeichen_setzen(text) from public, anon;
grant execute on function public.abzeichen_setzen(text) to authenticated;

-- mitglieder_profile liefert zusätzlich das gewählte Abzeichen (Rückgabetyp ändert sich, daher drop + create)
drop function if exists public.mitglieder_profile();
create function public.mitglieder_profile()
returns table (
  user_id uuid, name text, seit timestamptz,
  builds int, feedbacks int, erledigt int, kommentare int, videos int, wuensche_erfuellt int, herzen int,
  abzeichen text
)
language sql stable security definer set search_path = ''
as $$
  select m.user_id,
    coalesce(m.discord_name, 'Mitglied'),
    coalesce(u.created_at, m.geprueft_am),
    (select count(*) from public.builds b where b.owner = m.user_id and coalesce(b.quelle,'user') <> 'import')::int,
    (select count(*) from public.feedback f where f.user_id = m.user_id)::int,
    (select count(*) from public.feedback f where f.user_id = m.user_id and f.status = 'erledigt')::int,
    ((select count(*) from public.feedback_kommentare k where k.user_id = m.user_id)
      + (select count(*) from public.video_kommentare k where k.user_id = m.user_id))::int,
    (select count(*) from public.videos v where v.user_id = m.user_id)::int,
    (select count(*) from public.build_wuensche w join public.builds b on b.id = w.build_id
       where b.owner = m.user_id and w.user_id is distinct from m.user_id)::int,
    ((select count(*) from public.feedback_likes l join public.feedback f on f.id = l.feedback_id
       where f.user_id = m.user_id and l.user_id <> m.user_id)
      + (select count(*) from public.build_sterne s join public.builds b on b.id = s.build_id
       where b.owner = m.user_id and s.user_id <> m.user_id)
      + (select count(*) from public.build_wunsch_herzen h join public.build_wuensche w on w.id = h.wunsch_id
       where w.user_id = m.user_id and h.user_id <> m.user_id))::int,
    m.abzeichen
  from public.mitglieder m
  left join auth.users u on u.id = m.user_id
  where (select public.ist_mitglied()) or (select public.ist_admin())
$$;

revoke all on function public.mitglieder_profile() from public, anon;
grant execute on function public.mitglieder_profile() to authenticated;

commit;
