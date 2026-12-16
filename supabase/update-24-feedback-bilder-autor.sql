-- Update 24: Autor sieht eigene Feedback-Bilder, darf eigenes Feedback löschen; Hinweis „verarbeitet“ nach dem Löschen der Bilder
-- Einmal im Supabase SQL Editor ausführen (nach Update 23).

-- Lesen: Admins alles, Mitglieder ihren eigenen Ordner
drop policy if exists "feedback-bilder lesen" on storage.objects;
create policy "feedback-bilder lesen" on storage.objects for select to authenticated
  using (bucket_id = 'feedback-bilder'
         and (public.ist_admin() or (storage.foldername(name))[1] = auth.uid()::text));

-- Löschen: eigene Einträge (Mitglieder) bzw. alle (Admins); Bilder im eigenen Ordner ebenso
drop policy if exists "feedback loeschen" on public.feedback;
create policy "feedback loeschen" on public.feedback for delete to authenticated
  using (public.ist_admin() or (user_id = auth.uid() and public.ist_mitglied()));
grant delete on public.feedback to authenticated;
drop policy if exists "feedback-bilder loeschen" on storage.objects;
create policy "feedback-bilder loeschen" on storage.objects for delete to authenticated
  using (bucket_id = 'feedback-bilder'
         and (public.ist_admin() or owner_id = auth.uid()::text or (storage.foldername(name))[1] = auth.uid()::text));

-- Anzahl Bilder, die abgeholt und gelöscht wurden (setzt Claude beim Feedback-Lesen)
alter table public.feedback add column if not exists bilder_verarbeitet int not null default 0;

create or replace function public.feedback_setzen()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.user_id = auth.uid();
    new.autor = coalesce((select discord_name from public.mitglieder where user_id = auth.uid()), '');
    new.status = 'neu';
    new.erstellt_am = now();
    new.bilder_verarbeitet = 0;
    new.bilder = coalesce(array(select b from unnest(new.bilder) b
                                where b like auth.uid()::text || '/%' and b not like '%..%'), '{}');
  else
    new.user_id = old.user_id; new.autor = old.autor; new.kategorie = old.kategorie;
    new.text = old.text; new.erstellt_am = old.erstellt_am;
    new.bilder = coalesce(array(select b from unnest(new.bilder) b where b = any(old.bilder)), '{}');
  end if;
  return new;
end $$;
