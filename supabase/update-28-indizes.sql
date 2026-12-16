-- Update 28: Indizes auf Fremdschlüssel-Spalten (Supabase-Performance-Hinweis "unindexed foreign keys")
-- Unkritisch: legt nur Indizes an, ändert keine Daten. Mehrfach ausführbar.
create index if not exists build_freigaben_erstellt_von_idx on public.build_freigaben (erstellt_von);
create index if not exists build_sterne_build_id_idx on public.build_sterne (build_id);
create index if not exists builds_owner_idx on public.builds (owner);
create index if not exists feedback_user_id_idx on public.feedback (user_id);
create index if not exists feedback_likes_user_id_idx on public.feedback_likes (user_id);
create index if not exists rotationen_owner_idx on public.rotationen (owner);
