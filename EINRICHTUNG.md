# Einrichtung (für Admins)

> Die SQL-Dateien und die Edge Function (`supabase/…`) liegen im Branch **main**: https://github.com/Anii-Anko/wwm-builds/tree/main/supabase (nicht im Branch `website`, damit sie nicht öffentlich über die Seite abrufbar sind).


Technische Einrichtung der Seite. Die Anleitung für Mitglieder steht in der [README](README.md).


Gilden-Builds für Where Winds Meet: Must-haves, Rotationen, eigene Tastenbelegung und Rotations-Trainer.
Gear, Inner Ways und Mystic Skills verlinken auf den [Build-Planer](https://www.wherewindsmeetgame.org/tools/build-planner).

- Lesen und Eintragen: nur nach Discord-Login für Mitglieder des Gilden-Discords (per Datenbankregeln abgesichert)
- Tastaturbelegung: pro Person im Browser und im eigenen Konto gespeichert, teilbar als Code

## Aufbau

| Datei | Zweck |
|---|---|
| `index.html`, `css/`, `js/` | Die Website (GitHub Pages), Dateiübersicht in [ENTWICKLUNG.md](ENTWICKLUNG.md) |
| `supabase/schema.sql` | Tabellen, Datenbankregeln (RLS) und Rechte |
| `supabase/functions/verify-guild/index.ts` | Prüft nach dem Login, ob die Person auf dem Gilden-Discord ist |

## Einrichtung (einmalig)

1. **Datenbank:** Supabase → SQL Editor → Inhalt von `supabase/schema.sql` einfügen → Run.
2. **Edge Function:** Supabase → Edge Functions → Deploy a new function → Via Editor → Name `verify-guild` → Code aus `supabase/functions/verify-guild/index.ts` einfügen → Deploy.
3. **Discord-App:** [Discord Developer Portal](https://discord.com/developers/applications) → New Application → OAuth2 → Redirects:
   `https://fshmxedxfzbtusfyvbze.supabase.co/auth/v1/callback`
4. **Discord in Supabase:** Authentication → Sign In / Providers → Discord → aktivieren, Client ID und Client Secret aus Schritt 3 eintragen.
5. **Weiterleitung:** Authentication → URL Configuration → Site URL `https://anii-anko.github.io/wwm-builds/` und dieselbe Adresse unter Redirect URLs.

## Rotationen eintragen

Eine Zeile pro Rotation: `Name = aktion, aktion, aktion:h` (`:h` = halten).
Aktionen: light, heavy, defense, dodge, deflect, martial, special, dual, execute, swap, bow, mystic_1–4, still_water, lock, bow_shoot, bow_aim, team_1–5.

## Update 2 (Import + Icons)
`supabase/update-2-import-icons.sql` einmal im SQL Editor ausführen. Danach als Mitglied unter
`#import` die Import-Datei hochladen (Icons und Standard-Builds; liegt nicht im Repo).

## Update 4 (Online-Anzeige, Import gesperrt)
- `supabase/update-4-online-und-import-sperre.sql` im SQL Editor ausführen.
- Supabase → Realtime → Settings: „Allow public access to channels“ ausschalten (nur private Kanäle).
- Icons und Standard-Builds werden nur noch direkt über den SQL Editor eingespielt, nicht über die Website.

## Update 5 (Profile + private Rotationen)
- `supabase/update-5-profile-rotationen.sql` im SQL Editor ausführen (Tabellen `nutzer_tasten`, `rotationen`, nur Besitzer).
