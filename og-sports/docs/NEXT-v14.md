# OG SPORTS v14: Stand und Übergabe (24.12.2026)

v14 ist gebaut, gemessen und auf der Vorschau: Silber statt Violett, der FASTR-Komet ist der Zeiger. Technik: `V14_SILBER_KOMET.md`.
Messwerte und Blindnoten: `V14_ABNAHME.md`. Bildfolgen: `docs/qa/v14/`.

- **Vorschau:** https://og-sports-preview.fdambock.workers.dev (noindex in Header und Meta)
- **Worker-Ordner:** `C:/Users/Fabien/og-sports-sources/worker-v14/`: `site` = v14, `site-before-v14` = v13 (vorher per SHA gegen live geprüft).
  Zurück auf v13: dieselben Schritte mit `site-before-v14`.
- **Ausliefern ohne `wrangler`:** `py -3.12 manifest.py <site>` → `assets-upload-session` → `hochladen.py <site> <jwt> <hashes>` → PUT des
  Skripts nur mit `metadata` (`compatibility_date`, `assets.jwt`, `assets.config._headers` mit dem noindex-Header).

## Offen, nach Wirkung

1. **Silber, Dichte und 3D verfehlen das Ziel im Blindurteil** (7 / 6,5 / 6,5 statt 8 / 7 / 8). Größter Hebel: Schnittenden. Abgerissene Masse
   soll sich dick und rund zusammenziehen, heute bleiben Zipfel (`loose` und `c` in `RESOLVE_F`, Druck in `step`).
2. **SPORTS wird mitgerissen**, wenn man OG nach unten zieht. Idee: kleine Buchstaben fest, OG-Masse läuft davor vorbei.
3. **Echtes iPhone und echte Maus:** Safari, Finger, Wärme und Zeigergefühl hat noch niemand geprüft, nur Chrome ohne Fenster.
4. **Ladezeit am Handy:** ein Ausreißer mit LCP 3,5 s unter Volllast, Ursache offen.
5. **Zeiger:** Wer im System einen großen Mauszeiger eingestellt hat, verliert ihn hier. Das lässt sich im Browser nicht erkennen.

## Werkzeuge

- `scripts/v13/serve.py` → Seite auf Port 47133 (`/proto?site` zeigt nur das Logo). `site/lava.js` direkt ändern, die Kopie in `scripts/v13` ist v13.
- `scripts/v14/`: `film.py` (Bildfolge mit Komet), `zeiger.py <url> <ordner> [laden]` (K2 bis K7, L1), `farbe.py` (S1, S2), `stills.py` (Standbild,
  nach jeder Materialänderung neu). Masse und Seite weiter mit `scripts/v13/masse.py` und `seite.py`.
- venv: `D:/TAGESFABRIK/og-rc22/venv/Scripts/python.exe`, mit `-B`.

## Fallen

- Schwarze Strichmitte liest sich als Rinne, zwei getrennte Lichter als doppelte Kontur. Das Hauptlicht gehört nach vorn oben.
- Playwright übergibt einer Route-Funktion mit zwei Parametern die Anfrage als zweiten, auch wenn dort ein Vorgabewert steht.
- Ein waagrechter Fingerstrich war in Chrome „Zurück“. `overscroll-behavior-x: none` muss bleiben.
