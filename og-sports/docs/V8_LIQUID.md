# OG SPORTS v8: Das Logo aus flüssigem Metall (21.12.2026)

Anlass (Fabi, 21.12., wörtlich): „mir gefällt die OG sports website immer noch nicht machen wir es simpler sehr groß
mal das OG sports logo wie eine 3D art nur so leicht aus liquid und wenn man mit der maus durchfährt so leicht slimy
in einem etwas nach schwarz aber eher so gritty schwarzen hintergrund“

## Die Seite

Ein Bildschirm. Das offizielle Primärlogo (`og-primary-white.svg` aus `01_OG-SPORTS-Logo-offiziell/01_Wortmarke/SVG`,
byte-gleich mit `site/assets/og-sports-white.svg`, Hash im Test) steht sehr groß in der Mitte: 90 % der Breite am
Desktop, 92 % am Handy, nie höher, als der Raum über der Fußzeile erlaubt. Es ist aus leicht gewölbtem, flüssigem
Chrom auf weißer Basis gemacht. Darunter steht leise „Original Grind. Own Greatness.“ Die Fußzeile enthält © OG Sports GmbH · Wien, Kontakt (lokaler Entwurf im Dialog, nichts wird
versendet), Impressum (Inhalt unverändert) und DE/EN. Mehr nicht.

In Ruhe atmet das Logo kaum sichtbar: Die Kontur wabert um etwa 1 px, die Oberfläche schwillt langsam, die Spiegelung
wandert. Fährt man mit der Maus durch (Handy: Finger), zieht sich das Metall zäh mit der Spur, wölbt sich dort leicht
auf und fließt in unter 2 s ohne Nachfedern in die Form zurück. Die kleinen SPORTS-Buchstaben bleiben fast starr
(28 %), das große OG ist die Flüssigkeit. Das ist eine bewusste Entscheidung, damit die Wortmarke nie beschädigt
wirkt. Der Grund ist fast schwarz und gritty: Filmkorn mit 12 Bildern/s, grobe Flecken, Staubkörner, Vignette und ein
schwacher Lichtpool hinter dem Logo.

## Technik (`site/liquid.js`, eigene WebGL-2-Arbeit, keine Bibliothek)

1. **Distanzfeld aus dem SVG.** Das `<img>` im h1 wird einmal gerastert (0,8–1,6 px pro SVG-Einheit, je nach
   Bildschirm). Daraus entsteht eine exakte euklidische Distanztransformation (Felzenszwalb, mit Kantenglättung aus dem
   Alpha) und daraus zwei Felder: ein leicht geglättetes für die Kontur und ein stark geglättetes für die Wölbung.
   Ohne das zweite Feld knicken Innenecken und Strichmitten. Gezeichnet wird genau auf dem Rechteck des `<img>`; das
   SVG bleibt im DOM (Screenreader, erstes Bild, Fallback). Das Logo wird nie neu gezeichnet.
2. **Verschiebungsfeld.** Zwei RGBA16F-Ziele mit 1/4 Auflösung, abwechselnd beschrieben. Sie halten je Texel
   Verschiebung und Geschwindigkeit. Die Zeiger-Spur wird als Segment-Gauss eingetragen. Das Feld wird leicht
   mitgeführt und zäh verteilt. Eine kritisch gedämpfte Feder (ω 3,3/s, ζ 1) zieht es zurück. Jedes Pixel des Logos
   liest das Distanzfeld an `p − Verschiebung`.
3. **Schattierung.** Die runde Höhe (Wölbung 40 Einheiten, also jeder Strich gefüllt) liefert die Normalen. Die
   Nachbarn werden mitverschoben, so verziehen sich die Spiegelungen mit. Gespiegelt wird ein prozedurales Studio:
   Frontsoftbox, Himmel, weicher Horizont, Boden und zwei Streiflichter. Dazu kommen Fresnel, ein Glanzpunkt und
   ein Kontaktschatten. Nur Graustufen, ein Test verbietet Farbwerte im Shader.
4. **Anpassung.** Das Pixelverhältnis liegt anfangs bei höchstens 1,5. Fällt die Bildrate über 2 s unter 50 fps, sinkt
   es in Schritten bis 0,6. Ohne `EXT_color_buffer_float/half_float` bleibt das Logo ruhend (keine Interaktion).
5. **Ruhige Fassungen.** Bei `prefers-reduced-motion` entsteht ein einziges Standbild: keine Schleife, kein Zeiger,
   kein Korn-Flimmern. Ohne WebGL 2 lädt `liquid.js` gar nicht; das SVG steht dann auf einem CSS-Korngrund
   (SVG-feTurbulence). Ohne JavaScript erscheint das Impressum direkt unter dem Logo.
6. **Erste Malung.** Die erste Malung ist das SVG-`<img>` (`fetchpriority="high"`). `liquid.js` lädt erst nach `load`
   und blendet in 0,9 s über, an derselben Stelle.

Aufnahmen und Messungen: `scripts/v8_measure.py <url> <out> shots|iou|drag|fps|lcp|calm`. Der Haken `?capture` hält
die Schleife an und stellt `window.__liquid.pointer/advance/frame` bereit, damit Bilder deterministisch entstehen.
Belege: `docs/v8/`.

## Gate `/canvas-ui-check` (vor dem Bau, 21.12.)

```
CANVAS-UI CHECK — liquid / liquid-object (Canvas UI) in og-sports/hero
  1. purpose ......... yes — Fabis Wunsch ist genau dieser Effekt; er trägt die Marke, nicht Deko
  2. CSS enough? ..... no — Verformung + Spiegelung brauchen einen Shader
  3. brand fit ....... OG SPORTS, kein Registry-Profil; Obergrenze selbst gesetzt: ein Effekt, ganze Seite = Logo
  4. perf/conversion . gering: einzige Fläche, kein Formular dazwischen; gemessen 59,9 fps HD 530, LCP < 2 s
  5. mobile .......... Registry: liquid/liquid-object ohne freigegebene Mobilregel
  6. reduced motion .. disable (Policy) → Standbild ohne Bewegung
  7. tested .......... NICHT pilotiert (nicht vendored)
  8. license ......... MIT + Commons Clause; Nutzung im Produkt ok, Portieren verboten
  9. semantics ....... ja, h1 mit SVG-<img>, Canvas aria-hidden
 10. registry ........ liquid = EXPERIMENTAL, liquid-object = EXPERIMENTAL, beide nur context showcase
HARD STOPS: Registry-Status EXPERIMENTAL, Kontext hero nicht erlaubt
VERDICT: DO NOT USE (Canvas-UI-Bausteine)
```

Folge: Kein Canvas-UI-Baustein und auch keine Portierung (Commons Clause). Der Effekt ist eigener Code, so wie
`film.js` in v7. Die zehn Fragen gelten trotzdem für den eigenen Effekt: Er hat Zweck (1), braucht einen Shader (2),
steht allein auf der Seite (3), ist gemessen (4, unten). Das Handy ist mitgedacht (5: Finger ziehen, `touch-action:
none` nur auf dem Logo-Bereich, Fußzeile und Dialoge bleiben bedienbar). Reduced Motion ergibt ein Standbild (6), es
gibt eigene Messungen statt Pilot (7) und keinen Fremdcode (8). Der Inhalt bleibt DOM (9). Die 90/10-Regel ist hier
bewusst überschritten: Die Seite ist das Logo, Fabis ausdrücklicher Wunsch.

## Messung (21.12., lokal, Chrome headless auf der echten GPU, `docs/v8/*.json`)

| Punkt | Wert |
|---|---|
| Ruhe-Silhouette gegen das SVG (IoU, Bereich Logo + Rand), 1440×900 | **0,985** Geometrie-Maske · **0,975** Helligkeit > 34/255 |
| dasselbe, 390×844 @3× | **0,975** Geometrie · **0,968** Helligkeit |
| Zug durch das Logo (72 Bilder, 1,2 s), danach IoU über die Zeit | 0,25 s 0,904 · 0,5 s 0,941 · **0,75 s 0,963** · 1,0 s 0,976 · 1,5 s 0,984 · 2,0 s 0,984 (= Ruhe) |
| fps 1440×900, Intel HD 530 (ANGLE D3D11), 20 s mit Zeigerbewegung | **Mittel 59,9 · 5-%-Perzentil 59,5 · längstes Bild 17,2 ms** (Pixelverhältnis 1, keine Absenkung nötig) |
| Handy-LCP 390×844 @3×, Slow 4G (400 kbit/s, 400 ms), CPU 4×, kalter Cache, 3 Läufe | **1708 / 1644 / 1672 ms**, LCP-Element = SVG-Logo; 138 KB bis 5 s; Flüssig-Logo nach 5 s aktiv |
| Breiten 320 / 390 / 1440 | kein waagrechter Überlauf, keine JS-Fehler oder -Warnungen |
| Reduced Motion | Standbild, `interactive: false`, zwei Aufnahmen im Abstand von 800 ms identisch |
| ohne WebGL | `liquid.js` nicht geladen, SVG sichtbar (Deckkraft 1), Korngrund, keine Fehler |
| `npm run check` | 22/22 Tests, Build ok |

Bildreihe vorher/während/nachher: `docs/v8/drag-sequence.jpg` (oben links vorher, dann 3× während, 0,5 s und 2 s
nach dem Loslassen). Ruhebilder: `docs/v8/rest-1440.jpg`, `rest-390.jpg`, Fallback `fallback-no-webgl.jpg`.

Zur Helligkeits-IoU: Die Schwelle 34/255 liegt zwischen dem hellsten Grund (etwa 23/255 mit Korn) und der dunkelsten
Metallspiegelung (etwa 45/255). Bei der ersten Schwelle von 70 fielen dunkle Spiegelbänder als „nicht Logo“ heraus
(0,83). Die Geometrie-Maske ist die Deckung, mit der der Shader das Metall tatsächlich einblendet.

## Blindurteil (Claude-Unteragent je Runde, frisch, nur Fabis Wortlaut + 5 Bilder, Kriterien vorab fest)

| Runde | flüssig/3D | schleimig | Logo intakt | gritty | simpel + hochwertig |
|---|---|---|---|---|---|
| 1 | 7 | 7 | 7 | 6 | 8 |
| 2 | 7 | 7 | 8 | 7 | 8 |
| 3 | 8 | 7 | 6 | 6 | 8 |
| 4 (ausgeliefert) | 7 | **8** | 7 | 7 | 7 |

Nachgebessert wurde zwischen den Runden:
- Korn ohne Kachelmuster (Integer-Hash), dunkle Horizontnaht weicher.
- Feder statt reinem Abklingen, SPORTS fast starr.
- Volle Wölbung, Aufwölbung an der Spur, kein Nachfedern.
- Zweites, glattes Höhenfeld gegen die Eckdellen.
- Grobe Flecken und Staub im Grund, Logo am Handy optisch mittig.

**Das Ziel ≥ 8 auf allen fünf Kriterien ist nach den erlaubten 4 Runden nicht erreicht.** Die Noten schwanken
zwischen frischen Prüfern um ±1. Offen, nach Wirkung sortiert (Runde 4):
1. **Flüssiger statt Chromschlauch:** Die Spiegelung braucht mehr Kontrast (tiefe schwarze Bänder neben weißen
   Streifen), die Flanken sollen ins Schwarz kippen.
2. **Ecken und Spitzen:** Eine kleine Delle an der linken Innenecke des O, ein Glanzknick an den G-Spitzen und am
   Ansatz der G-Zunge. Abhilfe: die Wölbung an spitzen Winkeln über den Abstand zur Mittellinie ausblenden.
3. **Gritty:** Das Korn liest sich noch eher als feines Digitalrauschen. Es braucht eine grobere Kornstruktur
   (1,5–2 px) und eine sichtbarere, statische Fleckenstruktur.
4. **Handy:** Das Logo ist am Handy wegen des Seitenverhältnisses 3,7 : 1 nur ein schmaler Streifen. Möglich wäre
   eine gestapelte Handy-Fassung (OG groß, SPORTS darunter). Das würde aber das Primärlogo umbauen und braucht
   Fabis Wort oder eine Kit-Variante. Außerdem empfiehlt der Prüfer, SPORTS ruhiger zu zeichnen (weniger Chrom) und
   die Zeile noch leiser zu setzen.

## Rollback

- Code: `git revert <v8-commit>` auf `feat/og-sports-web` stellt v7 (`76ca902`) wieder her. Die v7-Dateien
  (`film.js`, `assets/v7/`) liegen unverändert im Repo.
- Vorschau-Worker: Kopie des v7-Stands unter `D:/TAGESFABRIK/og-rc22/worker/site-before-v8`. Zurück geht es so:
  `site` durch diese Kopie ersetzen und `wrangler deploy` aus `D:/TAGESFABRIK/og-rc22/worker` ausführen.
