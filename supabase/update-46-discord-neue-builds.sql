-- Update 46: Neue Builds automatisch per Discord-Webhook melden (mit Link zum Build).
-- Gemeldet wird, wenn ein Build veröffentlicht erstellt wird oder ein Entwurf veröffentlicht wird.
-- Nicht gemeldet: Entwürfe, Importe, Änderungen an bestehenden Builds.
-- Die Webhook-URL liegt verschlüsselt im Supabase Vault (nicht im Seiten-Code, für Mitglieder nicht lesbar).
-- Ohne hinterlegte URL passiert einfach nichts.
--
-- Einrichtung:
-- 1. Discord: Kanal → Kanal bearbeiten → Integrationen → Webhooks → Neuer Webhook → „Webhook-URL kopieren“.
-- 2. Diese Datei einmal im Supabase SQL Editor ausführen.
-- 3. Danach einmal (URL einsetzen):
--      select vault.create_secret('https://discord.com/api/webhooks/…', 'discord_builds_webhook');
--    URL später ändern:
--      select vault.update_secret((select id from vault.secrets where name = 'discord_builds_webhook'), 'https://discord.com/api/webhooks/…');
begin;

create extension if not exists pg_net;

create or replace function public.build_discord_melden() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_url text;
begin
  if new.entwurf or coalesce(new.quelle, 'user') = 'import' then return null; end if;
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'discord_builds_webhook' limit 1;
  if v_url is null or v_url = '' then return null; end if;

  perform net.http_post(
    url := v_url,
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := jsonb_build_object(
      'username', 'WWM Builds',
      'allowed_mentions', jsonb_build_object('parse', '[]'::jsonb),
      'embeds', jsonb_build_array(jsonb_build_object(
        'title', left('Neuer Build: ' || new.titel, 250),
        'url', 'https://anii-anko.github.io/wwm-builds/#build-' || new.id::text,
        'description', left(
          '**Martial Path:** ' || new.martial_path || E'\n' ||
          '**Von:** ' || new.autor ||
          case when coalesce(new.patch, '') <> '' then E'\n**Patch:** ' || new.patch else '' end ||
          case when cardinality(new.tags) > 0 then E'\n**Tags:** ' || array_to_string(new.tags, ', ') else '' end ||
          E'\n\n[Build ansehen](https://anii-anko.github.io/wwm-builds/#build-' || new.id::text || ')', 4000),
        'color', 13148235,
        'timestamp', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
      ))
    )
  );
  return null;
exception when others then
  -- Discord-Meldung darf das Speichern nie verhindern
  return null;
end $$;
revoke execute on function public.build_discord_melden() from public, anon, authenticated;

drop trigger if exists build_discord_neu on public.builds;
create trigger build_discord_neu after insert on public.builds
  for each row when (not new.entwurf) execute function public.build_discord_melden();

drop trigger if exists build_discord_veroeffentlicht on public.builds;
create trigger build_discord_veroeffentlicht after update of entwurf on public.builds
  for each row when (old.entwurf and not new.entwurf) execute function public.build_discord_melden();

commit;
