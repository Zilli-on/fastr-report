# OG SPORTS v16: eine feste Seite, ein verankertes Logo

Baut auf v15 auf (`V15_SCHNITT.md`). Kriterien und Messwerte: `V16_ABNAHME.md`.

## Seite (`index.html`, `styles.css`, `script.js`)

- **Nichts scrollt.** `body` ist fest (`position: fixed; inset: 0`), `overflow: hidden`, `overscroll-behavior: none`, `touch-action: pinch-zoom`. Ein Finger kann die Seite
  weder schieben noch neu laden, zwei Finger dürfen zoomen. Ein Strich, der am Bildrand beginnt, wird am iPhone zusätzlich abgefangen (dort wäre er „Zurück“).
- **Das Logo steht in der Mitte der sichtbaren Fläche**, „Own Greatness.“ hängt darunter. Kein Platz hängt vom Scrollen ab.
- **Alles andere ist einen Tipp entfernt:** Über uns, FASTR, Sportler, Kontakt, Impressum. Jede Ebene ist ein `<dialog>`: Name, Fokus, Escape und Zurück-Taste kommen vom Browser.
  Zu geht sie mit dem Kreuz, Escape oder einem Tipp daneben. Nur in der Ebene darf langer Text scrollen. Neu ist allein das Wort „Über uns“ als Knopf.
- **Ohne JavaScript** stehen alle Texte untereinander, dann scrollt die Seite normal.

## Körper (`lava.js`)

1. **Der Körper bewegt sich nie.** Feder, Mitziehen, Tipp-Stoß, Neigung zum Zeiger und Seegang der Kontur sind weg. `M` wird einmal gesetzt.
2. **Statt des Logos dreht sich das Studio** (`LM`): Die Lichter gleiten langsam über das Silber, ein wenig mit der Hand oder dem Telefon.
3. **Schnitt als Abstandsfeld** (`shape`): Kapseln entlang des Wegs, je Zelle der Abstand zur Lippe. Der Shader macht daraus dieselbe runde Schulter wie am Rand des Zeichens.
   Halbe Breite 10 bis 14 Einheiten (Strich: 71). Dadurch bleibt „OG“ lesbar.
4. **Kielwasser:** Hinter dem Finger steht der Spalt 0,34 s offen, dann treffen sich die Lippen und die Naht füllt sich (0,92 s). Bei langen Wegen schließen ältere Stücke bis zu
   sechsmal schneller (`pace`).
5. **Verdrängtes steht auf** (`swell`): Entlang der Lippen ist die Masse etwas höher.
6. **Welle** (`wave`): Jede Berührung schickt eine Welle durch die Haut des getroffenen Buchstabens. Sie biegt nur die Spiegelung, nie die Kontur, und läuft nicht in den Nachbarn.
7. **Keine Krümel:** Wo Rand und Lippe zugleich nah sind, wird die Ecke rund und ein dünner Rest verschwindet.
8. Längere Brennweite (`lens`) und halb so dicker Körper (`THICK`): Sonst wäre ein schmaler Spalt am Rand des Logos nicht durchsichtig.

## Finger

- Touch: Der Spalt öffnet sich mit dem Aufsetzen und bleibt, solange der Finger liegt. Maus: solange sie sich bewegt.
- Es zählt genau ein Finger, erkannt an seiner Nummer. Kommt ein zweiter dazu, lässt die Hand los (Zoom).
- `comet.js`: unter dem Finger etwas größer (15 statt 12,5 px), ab dem ersten Augenblick da. Die Schweife ragen unter der Fingerkuppe hervor.
- Offene Ebene: Die Masse ruht, sobald der letzte Schnitt zu ist. Vor dem Schließen zeichnet `wake()` einmal frisch.

## Werkzeuge (`scripts/v16/`)

Server und venv wie in `NEXT-v14.md`.
- `finger.py <url> [format ...]`: echte Berührungen auf der laufenden Seite, Kontur je Bild über `?probe`.
- `ebenen.py <url> <ordner> [webkit]`: Ebenen, Texte gegen v15 (`tests/texts-v15.json`), Kontrast, Fallbacks.
- `bilder.py <url?capture> <ordner> [w h dpr]`: Ruhebild und zehn Schnitte.
- `kruemel.py <url?capture> [w h dpr]`: lose Reste und Spaltbreite, wiederholbar Bild für Bild.
- `vergleich_fps.py <url alt> <url neu>`: zwei Fassungen abwechselnd auf beiden Grafikkarten, mit CPU-Last.
- `scripts/v14/stills.py` schreibt jetzt nach `assets/v16`.

## Look (Etappe 2)

- **SPORTS** ist jetzt derselbe gegossene Körper wie OG, nur auf seine schmalen Striche verkleinert (`SMALL`, `TINY`). Auf kleinen Bildschirmen ist er etwas matter poliert, sonst
  zerfällt er in Linien.
- **Kante:** Der wahre Rand wird aus der Deckung der offiziellen SVG gelesen (halbe Pixel zählen). Ein Randpixel mittelt drei Blicke ins Studio. Beides nimmt den Rändern die Punktlinien.
- **Raum:** dunklere Wände im Spiegelbild, dadurch dunkler Rand und klare Lichtlinien. Weicher Schatten.
- **Hochformat:** Lampe oben, Lichtfleck auf dem Boden unten. Eine Spiegelung des Logos im Boden wurde probiert und verworfen, sie las sich wie ein Wasserzeichen.
  Ebenso verworfen: Fensterstreben im Hauptlicht, sie sahen wie Kratzer aus.

## Fallen

- `shadow` statt `cast`: `cast` ist in GLSL ES 3.0 reserviert, die Seite startet dann ohne sichtbaren Fehler nur mit dem Standbild.
- Der Rechner ist unter Last langsam: Bei wenigen Bildern je Sekunde wird aus einem schnellen Wischen ein langes Stück. Deshalb zerlegt `step` den Weg in Stücke von 24 Einheiten und
  begrenzt die offene Länge nach Weg, nicht nach Zeit.
- `finger.py` hatte zweimal leere oder falsche Konturen, Ursache war ein verlorener Grafikkontext unter Volllast (trifft v15 genauso). Seitdem startet die Seite danach neu (`webglcontextrestored`), geprüft mit `WEBGL_lose_context`.
