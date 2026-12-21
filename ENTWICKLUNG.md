# Entwicklung: Dateien der Website

Kein Build-Werkzeug: GitHub Pages liefert die Dateien direkt aus. Nach dem Veröffentlichen einmal **Strg+F5**.

## Aufbau

| Datei | Inhalt |
|---|---|
| `index.html` | Seitengerüst (HTML aller Ansichten), lädt CSS und JS in fester Reihenfolge |
| `css/basis.css` | Grundlayout, Themes (Hell/Dunkel, Stile), Komponenten |
| `css/tusche-gold.css` | Wuxia-Ausbau für den Stil Tusche & Gold |
| `css/bereiche.css` | Bereiche: Anleitung, Trainer, Inner Ways, Kacheln, Editor, Navigation, Cheatsheet, Controller |
| `js/basis.js` | Supabase-Zugang, Sprache (`LANG`, `T`, `GT`) |
| `js/texte-de.js` | Deutsche Texte `I18N_DE`, Spielbegriffe `GAME_DE`, statische Übersetzung, Sprachschalter |
| `js/tasten.js` | Martial Paths, Aktionen, Standardbelegung, Tastatur- und Controller-Profile |
| `js/kern.js` | Nutzer/Rechte, Helfer (`$`, `esc`), Schrittformat, Rotations-Abschnitte und -Anzeige (ab 4 gleichen Schritten hintereinander nur einer mit Zähler „×n“, `rptGrp` in trainer.js; im Editor Zahl direkt änderbar, im Trainer „3/11“), Tasten-/Controller-Symbole |
| `js/datenbank.js` | Builds laden, Favoriten, Gesehen-Markierung. Private Entwürfe (`builds.entwurf`, SQL-Update 43): `entOk` = Spalte vorhanden, `entB` = Entwurf-Abzeichen, Filter „My drafts“ in der Quellen-Auswahl `#fs`, Knopf „Save draft“ neben „Save build“ (Formular und schwebende Leiste, `entUi` in formular-sets-stats.js); Entwürfe sieht nur der Ersteller (RLS), sie fehlen in News, Profil, Video- und Raid-Auswahl |
| `js/feedback.js` | Feedback (Status, Zähler, Bilder, Liste), Icons laden |
| `js/login.js` | Hell/Dunkel, Login, Online-Anzeige, Mitgliedsprüfung, Zugangsseite |
| `js/spieldaten.js` | Waffen, Sets, Stat-Pools, Substats, Attunement. Affixe mit Anzahl (`stats.affixe`, ersetzen in der Ansicht Good/Avoid) und Ausrüstung je Teil (`daten.ausr`, `normAusr`; wird nicht mehr angezeigt oder bearbeitet, bleibt aber beim Speichern erhalten; ohne eigene Affix-Liste werden die Anzahlen daraus gezählt, `ausrAffixe`). `daten.gear` ist das alte Set-Format, nicht verwenden |
| `js/builds.js` | Build-Liste, Build-Ansicht, Mystic Skills, Path-Abzeichen, Video-Links (`parseVid`: YouTube, Vimeo, Twitch, Streamable, Dateien) |
| `js/neuigkeiten.js` | News-Seite `#news` („Neuigkeiten“): Log aus Tabelle `aktivitaet` (SQL-Update 40, Trigger auf Builds, Feedback, Videos, Wünschen, Kommentaren) plus Seiten-Updates (gemergte PRs in `website`, öffentliche GitHub-API, 5 Min. zwischengespeichert; verlinkt wird der passende Bereich der Seite laut `NW_PG`, nie GitHub; PRs mit Label `intern` erscheinen nicht. Admins können Einträge löschen (Papierkorb, zweimal klicken): `aktivitaet` direkt, Seiten-Updates über Tabelle `news_versteckt` (SQL-Update 47)). Filter nach Art, Zähler in der Navigation (neu seit letztem Besuch, `localStorage` `wwm-nw-seen`), live über `js/live.js` |
| `js/live.js` | Live-Updates: Realtime-Kanal `live` (postgres_changes auf `builds`, `build_wuensche`, `build_wunsch_herzen`, `feedback`, `feedback_kommentare`, `feedback_likes`, SQL-Update 37; `aktivitaet` aus Update 40). Bei Änderungen werden Liste, Wünsche, offene Build-Ansicht und Feedback neu geladen; offene Formulare und angefangene Kommentare bleiben erhalten |
| `js/wuensche.js` | Build-Wünsche: Tab „Wünsche“ auf der Builds-Seite (Martial Path + optionaler Kommentar), Klick öffnet das Build-Formular mit passenden Waffen, beim Speichern wird der Wunsch erfüllt. Tabelle `build_wuensche` aus SQL-Update 34/35. Herzchen („Will ich auch“, wie Feedback-Likes, nicht für eigene Wünsche, sortiert offene Wünsche) in `build_wunsch_herzen` aus Update 36. Reservieren („Ich baue das“, Spalten `claim_user`/`claim_name`/`claim_am`, RPC `wunsch_claimen`) aus Update 42. Entwurf zum Wunsch (`claim_build`, RPC `wunsch_entwurf`, „is building“ statt „Claimed“, Veröffentlichen erfüllt) aus Update 49 |
| `js/cheatsheet.js` | Cheatsheet, Tastenprofil-Auswahl, Bild-Export, alte Teilen-Links |
| `js/formular.js` | Build-Formular: Inner-Way-Tier, Mystic-Slots, Path |
| `js/rotation-editor.js` | Rotations-Editor (Aktionsleiste, Abschnitte, Schritte). Im Build-Formular Knopf „Duplizieren“ je Rotation (`rotDup`: Kopie einer Basic-Rotation wird Advanced, auch im Namen) |
| `js/meine-rotationen.js` | Private Rotationen (Reiter „Meine Rotationen“ im Trainer, `#trainer/rotationen`; alter Link `#rotationen` leitet um): Liste, Editor-Kopf, Speichern, In Build übernehmen |
| `js/formular-sets-stats.js` | Build-Formular: Attunement, Sets, Stats, Breakpoints/Special, empfohlene Belegung, Speichern |
| `js/einstellungen.js` | Tastenbelegung, Erfassen, Controller, Gamepad, Belegungen anderer |
| `js/trainer.js` | Trainer, Waffen-Icons, Schrittzeilen je Waffe. Oben nur die Schritte (`fitTr` verkleinert sie, bis alles ins Fenster passt), Abschnitts-Erklärungen darunter (`#tr-notes`) |
| `js/lexikon.js` | Lexikon-Daten (Waffen, Inner Ways, Tiers) und Anzeige |
| `js/anleitung.js` | Anleitung (README.md als Markdown) |
| `js/videos.js` | Videogalerie: Kacheln, große Ansicht mit Kommentaren (Dialog), Formular, Videos im Build. Tabellen `videos`/`video_kommentare` aus SQL-Update 30, Vorschaubild (`bild`) aus 31, Gesehen-Markierung `video_gesehen` aus 32 |
| `js/raids.js` | Reiter „Raids“ (`#raids`, vorerst nur für Admins und Raid-Planer sichtbar: `rdOn()`, auch Raid-Rollen und Raid-Einträge in den News; zum Freischalten `rdOn` auf `()=>true`). Keine wöchentliche Anmeldung (SQL-Update 53): Reiter „Rollen“ (`#raids`) mit eigenen Raid-Rollen (Tabelle `raid_rollen`, Spalte `eintraege`: erster Eintrag = Main, weitere = Alternativen; Rollen Tank/Heal/Support/DPS mit Wuxia-Symbolen `RD_SVG` (Schild mit Taiji, Fächer, Banner, Jian) und Nah-/Fernkampf je Path aus `PROLE` (`rdRange`); derselbe Editor in Einstellungen → Raid-Rollen, `rdRolesDraw`) und Übersicht aller Mitglieder mit Zählern je Rolle. Reiter „Teams“ (`#raids/teams`): Team-Vorschlag für 10er/5er (`rdGenRun`: zuerst Tank/Heal/Support mit Main-Spielern, dann mit Alternativen, dann DPS, reihum über die Teams; leere Plätze = AI; Aufstellung, Teamanzahl und Mitspieler änderbar, „Neu mischen“, optional mit getauschten Main-Rollen: jede Person bekommt zufällig eine ihrer Rollen als Hauptrolle), Raid-Planer speichern ihn als Teams (Tabelle `raid_teams`, ersetzt die gespeicherten Teams derselben Größe) und ändern einzelne Plätze. Raid-Guides pro Boss (`#raids/guides`, Video + Markdown-Text, Kommentare; Tabellen `raid_guides`, `raid_guide_kommentare`). Planer = Admins + Tabelle `raid_planer` (RPC `ist_raid_planer`). Die alten Termine (`raids`, `raid_anmeldungen`, Updates 41–48) nutzt die Seite nicht mehr, alte Links landen auf `#raids` |
| `js/profil.js` | Mini-Profile: Klick auf einen Namen (`mpN(id,name)`, überall wo Namen stehen) öffnet `#mpdlg` mit Zahlen und Abzeichen, daneben das wichtigste Abzeichen klein. Daten aus RPC `mitglieder_profile` (SQL-Update 38), Abzeichen-Regeln in `MPB`. Im eigenen Profil wählt ein Klick das angezeigte Abzeichen (RPC `abzeichen_setzen`, Spalte `mitglieder.abzeichen`, SQL-Update 39). Nur Anerkennung, keine Punkte oder Rangliste |
| `js/app.js` | Sprungleiste, Nach-oben, Speichern-Button, `route()`, Tabs, Icon-Dropdowns, Start. Lädt zuletzt |
| `img/` | Favicon, App-Symbole (风-Siegel) und Link-Vorschaubild `vorschau.png` (1200×630), eingebunden im `<head>` von `index.html` |
| `img/anleitung/de`, `img/anleitung/en` | Screenshots der Anleitung (WebP, 1280 px breit, Beispieldaten ohne echte Mitglieder). Eingebunden in README.md / README.en.md als eigene Zeile `![Bildunterschrift](img/anleitung/de/x.webp)` |

## Regeln

- Alle JS-Dateien sind klassische Scripts (keine Module) und teilen sich einen gemeinsamen globalen Bereich: `const`/`let`/`function` einer Datei sind in allen anderen sichtbar. Namen müssen daher über alle Dateien eindeutig sein.
- Die Reihenfolge in `index.html` zählt. Code, der **beim Laden** sofort läuft, darf nur Dinge aus derselben oder früheren Dateien benutzen. In Funktionen und Event-Handlern ist alles erlaubt.
- Was asynchron starten kann (z. B. `onAuthStateChange`), steht in `js/app.js` direkt vor dem Start, weil zwischen zwei Scripts schon Timer laufen können.
- Neue deutsche Texte: eigene `Object.assign(I18N_DE,{…})`-Zeile in `js/texte-de.js` (weniger Konflikte bei parallelen Änderungen).
- Neue CSS-Regeln ans Ende der passenden CSS-Datei; die Reihenfolge der Dateien entspricht der früheren Reihenfolge im `<style>`.
- Neue Datei: `<script src>` bzw. `<link>` an der passenden Stelle in `index.html` eintragen und diese Tabelle ergänzen.
- Icons (Tabelle `icons`) werden im Browser zwischengespeichert (`js/feedback.js`, `loadIcons`). Neue Icons erscheinen automatisch. Ersetzt ein SQL-Update **bestehende** Icons (gleicher Schlüssel), `ICO_VER` um 1 erhöhen, sonst sieht man die alten bis zu 3 Tage lang.
- Skripte laden mit `defer` (Reihenfolge bleibt erhalten). Neue Scripts ebenfalls mit `defer` eintragen.
- Schriften: `index.html` lädt nur die des Standard-Stils Tusche & Gold, die Stile Klar/Neon laden ihre per Script nach. Das Siegel-Zeichen 风 kommt als Ausschnitt (`text=`); bei neuen chinesischen Zeichen den `text=`-Parameter ergänzen.
- PRs in `website` erscheinen automatisch als „Seiten-Update“ in den News. Reine Korrekturen, Bugfixes und Technik-Änderungen bekommen beim Erstellen das Label `intern`, dann bleiben sie draußen. Neue Funktionen ohne Label.
- SQL-Updates und Edge Function liegen im Branch `main` (Ordner `supabase/`), nicht hier im Branch `website`.
- Alle `js/`- und `css/`-Einträge in `index.html` tragen `?v=<Version>`, damit Browser nach einem Update nicht die alten Dateien aus dem Cache nehmen. Bei jeder Änderung an JS/CSS die Version überall auf einmal erhöhen, z. B. `sed -i -E 's/\?v=[0-9]+/?v=2026122202/g' index.html`.
