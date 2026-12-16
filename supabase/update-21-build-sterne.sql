-- Update 21: Builds mit Stern als Favorit markieren (pro Person, eigene Liste „Meine Favoriten“)
-- Einmal im Supabase SQL Editor ausführen.

create table if not exists public.build_sterne (
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  build_id    uuid not null references public.builds on delete cascade,
  erstellt_am timestamptz not null default now(),
  primary key (user_id, build_id)
);
alter table public.build_sterne enable row level security;

-- Nur eigene Sterne lesen/setzen/entfernen, nur Mitglieder
drop policy if exists "sterne eigene" on public.build_sterne;
create policy "sterne eigene" on public.build_sterne for all to authenticated
  using (user_id = auth.uid() and public.ist_mitglied())
  with check (user_id = auth.uid() and public.ist_mitglied());

revoke all on public.build_sterne from anon;
grant select, insert, delete on public.build_sterne to authenticated;
grant all on public.build_sterne to service_role;

-- Kontrolle
select tablename, policyname, cmd from pg_policies where tablename = 'build_sterne';
