# Import aus „Where Builds Meet“

Quelle: https://github.com/greydust/where-builds-meet (öffentlich, Daten als JSON in `data/`).

1. `git clone --depth 1 https://github.com/greydust/where-builds-meet` und Branch `website` dieses Repos als `web/` auschecken.
2. `python3 werkzeuge/wbm-import.py` liest je Path einen Build (`data/build/<path>/`) und eine Rotation (`data/rotation/<path>/`, Auswahl in `CHOICE`) und schreibt `out.json`. Am Ende stehen nicht zugeordnete Skills.
3. `python3 werkzeuge/wbm-import-json.py` baut daraus SQL-Inserts (Entwürfe von Anii).

Zuordnung: Skill-Tags → Taste (MartialArt = Q, Special, Light/Heavy, Charged = halten, Varied Combo = Heavy, Tab = Switch Weapon), Mystics nach erster Verwendung auf Slot 1–8, „Scroll to“ = Quick Switch; wechselt die Seite die Waffe ohne Scroll, wird ein Quick Switch eingefügt. Ausrüstung aus `gearByTier` (Stufe 100) inkl. Grund-Affix und Attunement.
