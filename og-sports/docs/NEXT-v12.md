# OG SPORTS v12: Übergabe (23.12.2026)

Auftrag: `AUFTRAG-v12-Lavalampe-2026-12-23.md` (lokal bei der Leitstelle). Kriterien: `docs/V12_ABNAHME.md`, vor dem Bau
committet und unverändert. Der erste Lauf endete an der Kontextgrenze **vor** dem Seitenbau.

## Stand

| Teil | Stand |
|---|---|
| Recherche | `docs/V12_RESEARCH.md` (Seitentests durch einen Unteragenten, Technikentscheidung am Ende) |
| Masse | `site/lava.js` läuft als Prototyp, **noch nicht in `index.html` eingebunden** |
| Seite v12 | **nicht begonnen**, die Seite ist weiterhin v11 |
| Abnahme A1–A9, B2–B5, Blindurteil | **nicht gemessen** |
| Vorschau-Worker | **unverändert v11**, nichts ausgeliefert, noch keine Sicherung nötig gewesen |

Bild des Stands: `docs/qa/v12/masse-stand1.jpg` (Reihe 1: Logo löst sich auf · Reihe 2: frei, Maus gleitet durch ·
Reihe 3: 0,8 s danach, 2,5 s danach, Tippen).

## Warum v8–v11 keinen Spaß machten

Die Masse war immer das Logo. Lesbarkeit verbot große Verformung, also blieb nur Wackeln, und jede Prüfrunde nannte es
„Chromschlauch“. v12 dreht das um: Normal ist die freie Lampe, das Zeichen ist der seltene Moment.

## Technik von `lava.js` (eigener Code, keine Bibliothek)

- **CPU:** Teilchenfluid mit doppelter Dichte-Relaxation (nach Clavet 2005), 2400 Teilchen (Handy 1150), 60 Schritte/s.
  Fäden, Risse und Zusammenfließen entstehen in der Simulation.
- **14 Körper** mit eigener Bahn. `home(kind, i, o)` legt je Szene fest, wohin sie wollen. Fertig geschrieben:
  `lamp`, `connect` (drei Massen tauschen Materie), `run` (Rudel, Lime), `seen` (Ring öffnet sich), `mark` (Logo).
  **Nur `lamp` und das Auflösen des Logos sind bisher im Bild geprüft.**
- **Entscheidende Lehre:** Teilchen tauschen den Körper, wenn beide dadurch näher ans Ziel kommen. Ohne diesen Tausch
  verklumpt alles zu einem Fladen, weil sich die Teilchen gegenseitig blockieren.
- **GPU:** Teilchen → kleines Feld (1/3 Auflösung) → Unschärfekette als Kuppelhöhe → ein Schattierungspass.
- **Logo:** Distanzfeld und Sitzplätze aus dem offiziellen `<img>` (`og-mark-white.svg`), nie nachgezeichnet. Etwa die
  Hälfte der Masse sitzt im Zeichen, dabei wird die Farbe weiß.
- **Eingabe:** Maus und Finger teilen die Masse und machen sie heiß. Tippen löst einen Stoßring aus. Scrollen schwappt.
- **Worte sind fest:** Elemente in `solids` verdrängen die Masse (Lesbarkeit, B4). Noch ungeprüft.

## Gemessen (nur die Masse, 1440×900, 20 s mit bewegter Maus, Chrome headless)

| Grafik | Mittel | 5-%-Perzentil | schlechtestes Bild | Pixelverhältnis |
|---|---|---|---|---|
| Intel HD 530 | 59,3 fps | 58,8 | 66,8 ms | 1 |
| GTX 970 | 59,8 fps | 59,2 | 49,7 ms | 1 |

Gemessen vor der letzten Farbänderung (nur Konstanten im Shader). Mit der ganzen Seite neu messen.

## Nächste Schritte

1. **Masse fertig machen.**
   - Die drei mittleren Körper kleben noch oft zusammen: mehr Abstand, Mitte leeren (A1).
   - Heiße Stellen sind zu flächig weiß: `pow(heat, 4.)` und Weißanteil senken, Adern statt Flächen.
   - Die Kante trägt einen gleichmäßigen Saum und wirkt dort wie ein Aufkleber.
   - Beim Auflösen des Logos wirken die Reste oben und unten krümelig (`mark` zum Start, zu kleine Stücke).
   - Danach A1–A9 messen. `window.__lava.mask()` liefert mit `?capture` die Silhouette.
2. **Seite bauen**, Texte nur aus v11 und v7 (`git show 76ca902:og-sports/site/index.html`):

   | Abschnitt | Text | Szene |
   |---|---|---|
   | Start | Own Greatness. | Logo löst sich → `lamp` |
   | Verbindung | Die richtigen Menschen, die richtigen Marken, die richtigen Sportler. | `connect` |
   | FASTR | Wir laufen schnell. Und zusammen. | `run`, Lime |
   | Sportler | Gesehen werden. | `seen` |
   | Du | Sportler, Marke oder einfach dabei? + Kontakt-Dialog, Impressum | `mark` |

   Aufruf: `start({ canvas, scenes: [{ el, kind, mark }], solids, onFirst, capture })`. Das SVG bleibt erste Malung (LCP).
   Reduced Motion und ohne WebGL: vorgerendertes Standbild, `lava.js` gar nicht laden.
3. **Tests** in `tests/site.test.mjs` auf v12 umstellen (sie prüfen noch Film und `mercury.js`), Garantien behalten.
4. **Abnahme** nach `V12_ABNAHME.md`, Videos, Blindurteil (höchstens 4 Runden).
5. **Ausliefern:** Worker-Ordner von `D:/TAGESFABRIK/og-rc22/worker` (nur lesen) nach
   `C:/Users/Fabien/og-sports-sources/worker-v12/` kopieren, v11 dort als `site-before-v12` sichern, dann deployen.

## Werkzeuge (`scripts/v12/`)

- `python serve.py` → Seite plus `/proto` auf Port 47123, gibt die eigene PID aus.
- `<venv>/python -B shot.py aus.jpg "http://127.0.0.1:47123/proto?capture" [b h dpr]` → Bogen mit 9 Bildern.
- `<venv>/python -B fps.py http://127.0.0.1:47123/proto intel|nvidia [scroll]` → Bildrate. Bogen plus
  beide Grafikkarten dauern zusammen über 2 Minuten, also im Hintergrund starten.
- venv: `D:/TAGESFABRIK/og-rc22/venv/Scripts/python.exe`, mit `-B`, damit auf D: nichts geschrieben wird.
