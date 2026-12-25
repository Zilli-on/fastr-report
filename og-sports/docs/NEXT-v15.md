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

---

# Auftrag v16: eine feste Seite (noch nicht begonnen)

Brief: `C:/JARVIS/state/leitstelle-puls/briefs/og-v16-2026-12-24.md` (Wortlaut Fabi, Messwerte, Abnahme). An v16 ist **nichts gebaut**, live und im Branch steht v15.
Reihenfolge: Punkte 1 bis 3, ausliefern, melden, danach der Look. Zuerst `docs/V16_ABNAHME.md` festlegen und committen.

## Warum sich alles verschiebt (aus dem Code gelesen, nicht einzeln gemessen)

In `site/lava.js` bewegen fünf Dinge mehr als die Stelle unter dem Finger:

1. **Scrollen:** `readPage()` fährt das Logo zwischen fünf Plätzen und ruft `nudge()`, damit die Masse nachschwappt. Mit fester Seite fällt beides weg, ebenso `pose`
   (`connect`, `run`, `seen`) samt `pull` im Shader.
2. **Drehung:** In `step()` neigt sich das ganze Logo zum Zeiger (`wy` bis 0,31, `wp` bis 0,17 rad). Beim Wischen sieht das wie Wegrutschen aus. Beim Finger ganz
   abschalten oder auf einen Bruchteil senken, dazu die Neigung über `deviceorientation` prüfen.
3. **Mitziehen:** `tx`/`ty` ziehen die Haut bis 18 Einheiten in Fahrtrichtung, längs zum Strich 30 zur Seite, mit Reichweite `d2 / 4000` (rund 45 Einheiten Streuung). Kleiner und enger.
4. **Tippen:** `burst()` stößt mit 330 nach außen und reißt ein Loch mit Radius 56.
5. **Seegang:** `pour()` und die Beulen im Shader bewegen die Form auch in Ruhe. Die Grenze IoU ≥ 0,99 darum gegen die unberührte Form **zur selben Zeit** messen
   (zweiter Lauf ohne Finger, gleiche `time`), nicht gegen das SVG: Dagegen liegt schon die Ruhe bei 0,958.

## Schmaler und tiefer schneiden

- Ein Spalt schließt sich im Feld von selbst, wenn seine halbe Breite unter rund 0,67 × Streuung liegt: O 15, G 11,6 Einheiten (`SO`, `SG`, `spread`). Wer nur `R`
  verkleinert, bekommt gar keinen Schnitt mehr. `SO`/`SG` und die Zellgröße `GS` müssen mit.
- Damit „OG“ lesbar bleibt, wäre eine tiefe Rinne statt eines Durchbruchs denkbar: im Spalt eine Resthöhe stehen lassen. Idee, nicht erprobt.
- `hurry` in `step()` schließt ältere Schnitte schneller, sobald neue entstehen. Hebel für „höchstens ein offener Schnitt je Buchstabe“.

## Seite

- `site/styles.css`: `.part` mit `min-height: 100svh`, `.hero` am Handy mit `padding: 27svh 0 9svh` (bewusst oberhalb der Mitte, widerspricht v16) und `scroll-behavior` fallen weg.
- `touch-action: pinch-zoom` erlaubt nur den Zwei-Finger-Zoom und verbietet das Wischen. Dazu `user-select`, `-webkit-touch-callout`, `contextmenu` und `overscroll-behavior`.
- `resize` in `lava.js` ignoriert am Handy Höhenänderungen unter 120 px. Mit `dvh` neu prüfen.
- Für die Ebenen gibt es schon `<dialog class="notes-dialog">` mit Fokus-Rückkehr in `script.js`. `comet.js` legt sich über jeden geöffneten Dialog.
- `tests/site.test.mjs` verlangt fünf Abschnitte mit `data-lava` und `pose.*`. Diese Tests ändern sich mit dem Auftrag, die Texte selbst müssen erhalten bleiben.
- Die Messskripte `masse.py`, `schnitte.py`, `icon.py` brauchen `?capture` und `__lava.box`. `seite.py` springt zu den fünf Abschnitten und muss angepasst werden.

## Werkzeuge, neu im Repo

`scripts/v15/jury.py <ordner> [port]` (Bilder für Blindrunden), `scripts/v15/vergleich.py <ordner>` (Vorschau per SHA). Playwright-Läufe dauern unter Fremdlast 1 bis 4 Minuten,
Zeitlimits großzügig setzen. Der Server auf Port 47133 ist beendet.
