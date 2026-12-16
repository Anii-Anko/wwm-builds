-- Update 23: Bilder im Feedback (z. B. fehlende Icons nach Updates)
-- Einmal im Supabase SQL Editor ausführen.
-- Speicher: privater Storage-Bucket "feedback-bilder", Pfad <user_id>/<zufall>.<endung>
-- Hochladen: nur Mitglieder, nur in den eigenen Ordner, PNG/JPG/WebP, max. 20 MB (Bucket-Limit, geändert 16.12.; Projekt-Obergrenze 50 MB), max. 4 Bilder pro Eintrag.
-- Ansehen und Löschen: nur Admins (Uploader darf eigene Dateien wieder löschen, falls das Absenden scheitert).
-- Bilder werden beim Feedback-Lesen von Claude abgeholt und danach gelöscht (Routine siehe Projekt-Memory).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('feedback-bilder', 'feedback-bilder', false, 20971520, array['image/png','image/jpeg','image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "feedback-bilder hochladen" on storage.objects;
create policy "feedback-bilder hochladen" on storage.objects for insert to authenticated
  with check (bucket_id = 'feedback-bilder' and public.ist_mitglied()
              and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "feedback-bilder lesen" on storage.objects;
create policy "feedback-bilder lesen" on storage.objects for select to authenticated
  using (bucket_id = 'feedback-bilder' and public.ist_admin());
drop policy if exists "feedback-bilder loeschen" on storage.objects;
create policy "feedback-bilder loeschen" on storage.objects for delete to authenticated
  using (bucket_id = 'feedback-bilder' and (public.ist_admin() or owner_id = auth.uid()::text));

-- Bildverweise am Eintrag (Pfade im Bucket); alte Einträge bekommen eine leere Liste
alter table public.feedback add column if not exists bilder text[] not null default '{}';
alter table public.feedback drop constraint if exists feedback_bilder_max;
alter table public.feedback add constraint feedback_bilder_max check (coalesce(array_length(bilder, 1), 0) <= 4);

-- Trigger: beim Anlegen nur Pfade aus dem eigenen Ordner zulassen; beim Ändern dürfen (Admins) die Liste nur leeren/kürzen
create or replace function public.feedback_setzen()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.user_id = auth.uid();
    new.autor = coalesce((select discord_name from public.mitglieder where user_id = auth.uid()), '');
    new.status = 'neu';
    new.erstellt_am = now();
    new.bilder = coalesce(array(select b from unnest(new.bilder) b
                                where b like auth.uid()::text || '/%' and b not like '%..%'), '{}');
  else
    new.user_id = old.user_id; new.autor = old.autor; new.kategorie = old.kategorie;
    new.text = old.text; new.erstellt_am = old.erstellt_am;
    new.bilder = coalesce(array(select b from unnest(new.bilder) b where b = any(old.bilder)), '{}');
  end if;
  return new;
end $$;
