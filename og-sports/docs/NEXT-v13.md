# OG SPORTS v13: Stand und Übergabe (24.12.2026)

v13 ist gebaut, gemessen und auf der Vorschau. Konzept und Technik: `V13_LOGO.md`. Messwerte und Blindnoten: `V13_ABNAHME.md`.

- **Vorschau:** https://og-sports-preview.fdambock.workers.dev (noindex in Header und Meta)
- **Worker-Ordner:** `C:/Users/Fabien/og-sports-sources/worker-v13/`: `site` = v13, `site-before-v13` = v12 (vor dem Austausch per SHA gegen
  live geprüft). Zurück auf v12: dieselben Schritte mit `site-before-v13`.
- **Ausliefern ohne `wrangler`:** `manifest.py <site>` → `assets-upload-session` → `hochladen.py <site> <jwt> <hashes>` → PUT des Skripts
  (alles in `worker-v13`, `hochladen.py` kennt dort auch webp, ico, glb, webmanifest).
- Der Worker-Ordner enthält nur die 19 Dateien, die v13 lädt, nicht das ganze `site/`.
- **Bildfolgen:** `docs/qa/v13/`

## Offen, nach Wirkung

1. **Dichte (Blindnote 6):** Beim Ziehen längs durch einen Strich entstehen zwei schmale Bänder. Idee: Kraft des Zeigers entlang der
   Strichrichtung kleiner als quer dazu, damit er quer schneidet und längs nur eine Mulde drückt.
2. **3D (Blindnote 7):** Lichtbänder breiter. Normale für die Spiegelung aus einem geglätteten Feld nehmen (in `SHADE_F`, `ep` etwa 2,5 × `cell`).
   Strichmitte dunkler als der Rand.
3. **Spaß (Blindnote 7):** etwas mehr Nachschwingen (`DAMP`), Licht wandert mit dem Zeiger.
4. **Echtes iPhone fehlt:** Safari, Finger, Wärme. Bisher nur Chrome mit Drosselung. Neigung geht auf iOS nicht ohne Erlaubnis-Dialog.
5. Nicht mehr geladen, aber noch in `site/`: `film.js`, `film-warp.js`, `liquid.js`, `mercury.js`, `assets/v7`, `assets/v11`, `assets/v12`.

## Werkzeuge (`scripts/v13/`)

- `python serve.py` → Seite plus `/proto` auf Port 47133, gibt die eigene PID aus. `/proto` lädt `scripts/v13/lava.js`, die Seite `site/lava.js`.
  Nach einer Änderung am Prototyp kopieren.
- `film.py`, `page.py`, `shot.py <aus.jpg> "<url>?capture" [b h dpr]` → Bildfolgen. `masse.py`, `seite.py` → Abnahme. `stills.py` → Standbild.
- venv: `D:/TAGESFABRIK/og-rc22/venv/Scripts/python.exe`, mit `-B`.

## Fallen

- Fein aufgelöste Teilchen (SPORTS) haben viel mehr Nachbarn. Mit derselben Zähigkeit halten sie sich fest und finden nie zurück.
- Hindernis-Rechtecke um Worte (v12) sperrten beim Scrollen den Rückweg. Sie wirken jetzt nur auf gerade Weggeschobenes.
- Die ruhige Fassung immer ansehen: Messwerte sagten „ok“, während der Claim verdeckt war.
