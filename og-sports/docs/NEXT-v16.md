# OG SPORTS v16: Stand und Übergabe (24.12.2026)

v16 ist gebaut, gemessen und auf der Vorschau: eine feste Seite, das Logo steht verankert in der Mitte, der Finger schneidet nur dort, wo er ist. Technik: `V16_ANKER.md`.
Messwerte und Noten: `V16_ABNAHME.md`. Bilder: `docs/qa/v16/`.

- **Vorschau:** https://og-sports-preview.fdambock.workers.dev (noindex in Header und Meta)
- **Worker-Ordner:** `C:/Users/Fabien/og-sports-sources/worker-v16/`: `site` = v16, `site-before-v16` = v15 (vorher per SHA gegen live geprüft).
  Zurück auf v15: dieselben Schritte mit `site-before-v16`. Weg wie in `NEXT-v14.md`, danach `py vergleich.py site`.

## Offen, nach Wirkung

1. **Echtes iPhone:** Gefühl, Tempo, Zurück-Wischen vom Rand, Gummiband und Adressleiste hat dort noch niemand geprüft.
2. **Alle Look-Noten und „OG lesbar“ sind Selbsturteile.** Eine Blindrunde mit frischen Lesern steht aus (`bilder.py` liefert die Bilder).
3. **Innere G-Spitze:** am Handyformat stark vergrößert noch eine feine Punktlinie an der Unterkante. Hebel: `self` und `rim` in `SHADE_F`.
4. **„Über uns“** ist das einzige neue Wort auf der Seite (Knopf zur Ebene mit „Die richtigen Menschen, …“). Fabi kann es umbenennen.
5. **Kontakt** ist weiter nur ein Entwurf im Browser, es wird nichts versendet.

## Zum Weiterarbeiten

Stellschrauben in `lava.js`: `slit()` Breite, `HOLD`/`SHUT` Dauer, `shut()` offene Länge, `PITCH`/`THICK` Neigung und Tiefe, `SMALL`/`TINY` Körper von SPORTS.
Nach jeder Änderung `kruemel.py` (2 Minuten), vor dem Ausliefern `finger.py` auf allen Formaten (rund 35 Minuten unter Last) und `scripts/v14/stills.py`.
WebKit: `WEBKIT=<Pfad zu ms-playwright/webkit-2370/Playwright.exe> python scripts/v16/ebenen.py <url> <ordner> webkit`.
`docs/NEXT-RC22-BRIEF.md` ist fremd und wurde nicht angefasst.
