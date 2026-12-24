# OG SPORTS v15: Stand und Übergabe (24.12.2026)

v15 ist gebaut, gemessen und auf der Vorschau: richtiges FASTR-Icon als Zeiger, saubere Schnitte. Technik: `V15_SCHNITT.md`. Werte: `V15_ABNAHME.md`. Bilder: `docs/qa/v15/`.

- **Vorschau:** https://og-sports-preview.fdambock.workers.dev (noindex in Header und Meta)
- **Worker-Ordner:** `C:/Users/Fabien/og-sports-sources/worker-v15/`: `site` = v15, `site-before-v15` = v14 (vorher per SHA gegen live geprüft).
  Zurück auf v14: dieselben Schritte mit `site-before-v15`. Weg wie in `NEXT-v14.md`, danach `py vergleich.py site`.

## Offen, nach Wirkung

1. **Das G beim Durchschneiden:** Es zerfällt kurz in Teile. Hebel: höchstens ein offener Schnitt je Buchstabe, Streifschnitte ganz trennen oder ganz biegen (`along` in `step`).
2. **Silber 7 statt 8, 3D 7,5 statt 8:** Idee: echte Studio-Aufnahme als Spiegelbild statt gerechneter Lampen (`studio()`), dazu körnige Kante an der inneren G-Spitze.
3. **SPORTS** wirkt neben OG flacher.
4. **Echtes iPhone und echte Maus** hat noch niemand geprüft, nur Chrome ohne Fenster.
5. **Ein Hänger von 19,7 s** auf der HD 530 in einem von fünf Läufen, Ursache offen.

## Werkzeuge

`scripts/v15/`: `schnitte.py <url?capture> <ordner>` (fünf Schnitte als Bildfolge), `icon.py` (Icon gegen SVG), `offen.py` (wie lange ein Schnitt steht).
Server, venv und übrige Skripte wie in `NEXT-v14.md`. `scripts/v14/stills.py` schreibt jetzt nach `assets/v15`.
