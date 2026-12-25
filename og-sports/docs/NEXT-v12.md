# OG SPORTS v12: Stand und Übergabe (23.12.2026)

v12 ist gebaut, abgenommen und auf der Vorschau. Konzept und Technik: `V12_LAVA.md`. Messwerte und Blindnoten: `V12_ABNAHME.md`.

- **Vorschau:** https://og-sports-preview.fdambock.workers.dev (noindex)
- **Worker-Ordner:** `C:/Users/Fabien/og-sports-sources/worker-v12/`. Zurück auf v11: `site-before-v12` nach `site` kopieren und
  `npx wrangler deploy`. `D:/TAGESFABRIK/og-rc22/worker` ist nur noch Altbestand.
- **Filme:** `C:/Users/Fabien/og-sports-sources/v12-videos/` (30 Bilder/s, in Simulationszeit gerendert: sie zeigen die
  Bewegung, nicht die Bildrate). Überblick: `docs/qa/v12/filme-final.jpg`.

## Offen

1. Auf einem echten iPhone ansehen (Safari, Finger, Wärme). Bisher nur Chrome mit Drosselung.
2. Sehr schnelles Kreisen zerreißt die Masse in flache Streifen (größter Abzug im Blindurteil).
3. Handy: In einem von fünf Versuchen füllte sich die Lücke nicht binnen 6 s.
4. Beim schnellen Scrollen liegt kurz Masse hinter den Worten. Sie wird dort abgedunkelt, die Worte bleiben lesbar.
5. Nicht mehr geladene Dateien aus v7 bis v11 (`film.js`, `liquid.js`, `mercury.js`, `assets/v7`, `assets/v11`) liegen noch in `site/`.

## Warum v8–v11 keinen Spaß machten

Die Masse war immer das Logo. Lesbarkeit verbot große Verformung, also blieb nur Wackeln, und jede Prüfrunde nannte es
„Chromschlauch“. v12 dreht das um: Normal ist die freie Lampe, das Zeichen ist der seltene Moment.

## Werkzeuge (`scripts/v12/`)

- `python serve.py` → Seite plus `/proto` auf Port 47123, gibt die eigene PID aus.
- `<venv>/python -B shot.py aus.jpg "http://127.0.0.1:47123/proto?capture" [b h dpr]` → Bogen mit 9 Bildern.
- `<venv>/python -B fps.py http://127.0.0.1:47123/proto intel|nvidia [scroll]` → Bildrate. Bogen plus
  beide Grafikkarten dauern zusammen über 2 Minuten, also im Hintergrund starten.
- venv: `D:/TAGESFABRIK/og-rc22/venv/Scripts/python.exe`, mit `-B`, damit auf D: nichts geschrieben wird.
- `masse.py`, `seite.py`, `fps.py … scroll` → Abnahme. `cast.py` → Bildfolge in Echtzeit, auch für Referenzseiten.
- `page.py` alle Abschnitte · `scene.py` eine Szene (`/proto?capture&kind=run`) · `quiet.py` ruhige Fassung · `stills.py`
  Standbilder · `video.py` Filme.
- Falle: Endet ein Ausdruck in `page.evaluate` mit einer Funktion, ruft Playwright sie ohne Werte auf. `pointer(undefined)`
  machte so drei Filme schwarz. Darum endet der Ring-Code mit `;1`.
