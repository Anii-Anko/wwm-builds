-- Update 5: Tastaturbelegungs-Profile und private Rotationen (nur für den Besitzer sichtbar)
-- Einmal im Supabase SQL Editor ausführen.

create table if not exists public.nutzer_tasten (
  user_id     uuid primary key default auth.uid() references auth.users on delete cascade,
  daten       jsonb not null default '{}'::jsonb check (pg_column_size(daten) < 60000),
  geaendert_am timestamptz not null default now()
);
alter table public.nutzer_tasten enable row level security;
drop policy if exists "tasten eigene" on public.nutzer_tasten;
create policy "tasten eigene" on public.nutzer_tasten for all to authenticated
  using (user_id = auth.uid() and public.ist_mitglied())
  with check (user_id = auth.uid() and public.ist_mitglied());
revoke all on public.nutzer_tasten from anon;
grant select, insert, update, delete on public.nutzer_tasten to authenticated;

create table if not exists public.rotationen (
  id          bigint generated always as identity primary key,
  owner       uuid not null default auth.uid() references auth.users on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  schritte    jsonb not null default '[]'::jsonb check (jsonb_typeof(schritte) = 'array' and jsonb_array_length(schritte) <= 80),
  geaendert_am timestamptz not null default now()
);
alter table public.rotationen enable row level security;
drop policy if exists "rotationen eigene" on public.rotationen;
create policy "rotationen eigene" on public.rotationen for all to authenticated
  using (owner = auth.uid() and public.ist_mitglied())
  with check (owner = auth.uid() and public.ist_mitglied());
revoke all on public.rotationen from anon;
grant select, insert, update, delete on public.rotationen to authenticated;

-- Nachtrag: Waffen (Weapon 1/2) je privater Rotation
alter table public.rotationen add column if not exists waffen jsonb not null default '[]'::jsonb
  check (jsonb_typeof(waffen) = 'array' and jsonb_array_length(waffen) <= 2);
