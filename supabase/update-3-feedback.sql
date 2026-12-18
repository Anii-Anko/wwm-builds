-- Update 3: Wünsche & Vorschläge (Feedback) mit Betreiber-Zugriff
-- Einmal im Supabase SQL Editor ausführen.

create table if not exists public.admins (
  user_id uuid primary key references auth.users on delete cascade
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;
grant all on public.admins to service_role;

create or replace function public.ist_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;
revoke execute on function public.ist_admin() from anon, public;
grant execute on function public.ist_admin() to authenticated;

-- Betreiber eintragen (User-ID aus public.mitglieder):
-- insert into public.admins (user_id) values ('<user-id>') on conflict do nothing;

create table if not exists public.feedback (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  autor       text not null default '',
  kategorie   text not null check (kategorie in ('Wunsch','Bug','Daten fehlen/falsch','Sonstiges')),
  text        text not null check (char_length(text) between 3 and 2000),
  status      text not null default 'neu' check (status in ('neu','in Arbeit','erledigt')),
  erstellt_am timestamptz not null default now()
);
alter table public.feedback enable row level security;

-- Autor = geprüfter Discord-Name, Status beim Anlegen immer "neu"; nur Betreiber ändern den Status
create or replace function public.feedback_setzen()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.user_id = auth.uid();
    new.autor = coalesce((select discord_name from public.mitglieder where user_id = auth.uid()), '');
    new.status = 'neu';
    new.erstellt_am = now();
  else
    new.user_id = old.user_id; new.autor = old.autor; new.kategorie = old.kategorie;
    new.text = old.text; new.erstellt_am = old.erstellt_am;
  end if;
  return new;
end $$;
drop trigger if exists feedback_setzen on public.feedback;
create trigger feedback_setzen before insert or update on public.feedback
for each row execute function public.feedback_setzen();

drop policy if exists "feedback anlegen" on public.feedback;
create policy "feedback anlegen" on public.feedback for insert to authenticated
  with check (public.ist_mitglied());
drop policy if exists "feedback lesen" on public.feedback;
create policy "feedback lesen" on public.feedback for select to authenticated
  using ((user_id = auth.uid() and public.ist_mitglied()) or public.ist_admin());
drop policy if exists "feedback status" on public.feedback;
create policy "feedback status" on public.feedback for update to authenticated
  using (public.ist_admin()) with check (public.ist_admin());

revoke all on public.feedback from anon;
grant select, insert, update on public.feedback to authenticated;
grant all on public.feedback to service_role;
