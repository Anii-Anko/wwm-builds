-- Update 35: Build-Wünsche als erfüllt markieren (Verknüpfung mit dem Build, der dafür erstellt wurde)
-- Ändern: alle Mitglieder, aber nur die Spalte build_id. Autor/Zeit bleiben (Trigger galerie_setzen aus Update 30).
begin;

alter table public.build_wuensche add column if not exists build_id uuid references public.builds on delete set null;
create index if not exists build_wuensche_build_idx on public.build_wuensche (build_id);

drop policy if exists "wuensche erfuellen" on public.build_wuensche;
create policy "wuensche erfuellen" on public.build_wuensche for update to authenticated
  using ((select public.ist_mitglied()) or (select public.ist_admin()))
  with check ((select public.ist_mitglied()) or (select public.ist_admin()));
grant update (build_id) on public.build_wuensche to authenticated;

commit;
