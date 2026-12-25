# OG SPORTS v9: Das Logo als schwebender Quecksilberkörper im Universum (21./22.12.2026)

Anlass (Fabi zu v8, 21.12. ~22:40, Spracheingabe, gekürzt): „… es soll eher so wie schwebend sein und es soll 3D-Form
haben … so ein 3D-Körper … ich will, dass er wirklich so liquidmäßig sich so auch zerteilt und wieder zusammenfließt …
so wie Quecksilber … der Hintergrund … wie das Universum … Dark Matter-mäßig … irgendwie muss es Tiefe haben … und
irgendwie muss es sich so reinsaugen … ohne dass es sich wirklich bewegt …“

## Die Seite

Unverändert schlicht wie in v8: ein Bildschirm, das offizielle Primärlogo (`og-primary-white.svg`, byte-gleich mit
`site/assets/og-sports-white.svg`, Hash im Test) sehr groß, darunter „Original Grind. Own Greatness.“, Fußzeile mit
Kontakt (lokaler Entwurf), Impressum, DE/EN.

Neu ist der Körper:
- **3D-Körper.** Jeder Strich ist ein runder Quecksilberstrang mit Tiefe, breite Stellen wölben sich wie ein Kissen.
  Frontal deckt sich die Kontur mit dem SVG.
- **Schweben.** Der Körper hebt und senkt sich langsam (±7 Einheiten) und neigt sich leicht. Er folgt sanft der Maus
  bzw. am Handy dem Neigungssensor (`deviceorientation`, wo ohne Rückfrage verfügbar; iOS ohne Erlaubnis-Dialog → dort
  folgt er dem Finger). In Ruhe wogt die Oberfläche kaum sichtbar.
- **Zerteilen.** Fährt man mit Maus oder Finger durch, reißen Quecksilbertropfen unterschiedlicher Größe heraus. Sie
  werden entlang der Kantennormale aus dem Strich geschleudert, mit einem zähen Faden, der dünner wird und reißt, und
  hinterlassen eine weiche Mulde. Dann treiben sie frei.
- **Zusammenfließen.** Nach 0,7–1,05 s zieht eine kritisch gedämpfte Feder sie zurück. Sie verschmelzen per Smooth-Min
  mit weichen Hälsen, die Mulde füllt sich. Nach spätestens ~2,6 s ist jeder Tropfen daheim.
- **Universum.** Fast schwarz und unbewegt:
  - feine Dark-Matter-Filamente und Wolken, zur Mitte dichter und am Rand tiefschwarz
  - eine ruhende, flach gewundene Staubspirale, die zur Mitte zieht (der „Sog“)
  - ein schwarzes Herz direkt hinter den Buchstaben und ein hauchdünner Linsenring
  - Sternenstaub in vier Größen
  - Bewegung nur als leichte Parallaxe mit der Maus und feines Korn
- **Handy.** Das Logo ist einzeilig geblieben, nutzt aber 96 % statt 92 % der Breite (374 px bei 390).

## Technik (`site/mercury.js`, eigene WebGL-2-Arbeit, keine Bibliothek; `liquid.js`/v8 bleibt im Repo, lädt nicht)

1. **Feld aus dem SVG (CPU, einmal).** Das `<img>` wird gerastert. Daraus entstehen per exakter euklidischer
   Distanztransformation (Felzenszwalb) drei Kanäle in einer RGBA16F-Textur:
   - die scharfe Distanz (Kontur)
   - eine stark geglättete Distanz (Innenform ohne Grate)
   - die lokale Halbbreite des Strichs, als glattes Soft-Maximum (geblurrte 14. Potenzen) statt Max-Filter
   Das Logo wird nie neu gezeichnet. Die Kontur ist die Nulllinie dieses Feldes.
2. **Körper als Abstandsfunktion, Raymarching.** Über der 2D-Form liegt ein Höhenprofil: am Rand ein Kreisprofil mit
   Radius = Halbbreite (weich bei 42 Einheiten gedeckelt), innen ein sanftes Weiterwölben aus dem geglätteten Feld.
   Die orthografische Kamera schaut frontal, der Körper wird gedreht (Gieren/Nicken) und verschoben. Dadurch ist die
   frontale Silhouette exakt das SVG.
3. **Tropfen.** Bis zu 10 gleichzeitig, simuliert auf der CPU. Im Shader ist jeder Tropfen eine Kugel per Smooth-Min,
   dazu ein Faden als Kapsel zur Ursprungsstelle und eine glatte Mulde per Smooth-Subtraktion.
4. **Leistung.**
   - Raymarching nur im Rechteck, das Körper und Tropfen enthalten kann. Der Strahl startet direkt vor dem nächsten
     Metall und endet hinter der Platte.
   - Je Pixel wählt ein 2D-Test (Abstand zur projizierten Tropfenbahn) die nahen Tropfen als Bitmaske. Nur diese
     werden in der Abstandsfunktion gerechnet. Ohne Tropfen in der Nähe läuft der schnelle Pfad.
   - Das Universum wird einmal je Größe in eine Textur gebacken und pro Bild nur zweimal gelesen.
   - Das Pixelverhältnis startet bei höchstens 1,5. Unter 45 fps (2-s-Fenster) sinkt es in 0,2-Schritten bis 0,6,
     nach drei Fenstern über 57 fps steigt es wieder.
5. **Spiegelung.** Quecksilber spiegelt eine dunkle, glatte prozedurale Version desselben Himmels (Dunst, Sterne),
   eine große weiche Lichtfläche oben, eine breite Blüte rechts, ein weiches Horizontband und ein schwaches Licht von
   unten. Dazu kommen Fresnel, eine dichte, leicht kühlgraue Grundfarbe und Flanken, die ins Schwarz kippen.
   - Keine dünnen Kantenlinien mehr; das war in allen Runden der „Chromschlauch“-Vorwurf.
   - Keine 8-Bit-Himmelstextur in der Spiegelung, die verursachte Bänder.
   - Ein Test verlangt neutrale Farbkonstanten in der Spiegelung (Abweichung < 6 %) und verbietet Hex-Farben.
6. **Ruhige Fassungen.**
   - Bei `prefers-reduced-motion` gibt es ein einziges Standbild in neutraler Lage: kein Wogen, kein Korn-Flimmern,
     kein Zeiger.
   - Ohne WebGL 2 lädt `mercury.js` nicht. Das SVG steht auf einem CSS-Universum aus Verläufen und einer
     Daten-URI-Sternkachel.
   - Die erste Malung bleibt das SVG-`<img>`. `mercury.js` lädt erst nach `load` und blendet über.

Mess-Haken `?capture`: `window.__liquid.pointer/advance/frame/neutral/pose/look/hold/drops`. `neutral()` hält die
frontale Lage, damit die Kontur gegen das SVG gemessen werden kann. Das leichte Wogen bleibt dabei an.

## Gate `/canvas-ui-check` (vor dem Bau, 21.12.)

```
CANVAS-UI CHECK — liquid / liquid-object (Canvas UI) in og-sports/hero
  1. purpose ......... yes — Fabis Wunsch ist genau dieser Effekt; er trägt die Marke, nicht Deko
  2. CSS enough? ..... no — 3D-Körper, Spiegelung und Zerteilen brauchen einen Shader
  3. brand fit ....... OG SPORTS, kein Registry-Profil; Obergrenze selbst gesetzt: ein Effekt, ganze Seite = Logo
  4. perf/conversion . gering: einzige Fläche, kein Formular dazwischen; gemessen unten
  5. mobile .......... Registry: liquid/liquid-object „unsupported“
  6. reduced motion .. disable (Policy) → Standbild ohne Bewegung
  7. tested .......... NICHT pilotiert (nicht vendored)
  8. license ......... MIT + Commons Clause; Nutzung im Produkt ok, Portieren verboten
  9. semantics ....... ja, h1 mit SVG-<img>, Canvas aria-hidden
 10. registry ........ liquid = EXPERIMENTAL, liquid-object = EXPERIMENTAL, beide nur context showcase
HARD STOPS: Registry-Status EXPERIMENTAL, Kontext hero nicht erlaubt, kein Mobil-Fallback der Bausteine
VERDICT: DO NOT USE (Canvas-UI-Bausteine)
```

Folge wie in v8: kein Canvas-UI-Baustein und keine Portierung. Der Effekt ist eigener Code. Die zehn Fragen gelten
trotzdem für den eigenen Effekt:
- Er hat einen Zweck (1) und braucht einen Shader (2).
- Er steht allein auf der Seite (3) und ist gemessen (4).
- Am Handy funktioniert er mit Finger und Neigungssensor (5); `touch-action: none` gilt nur im Hero.
- Reduced Motion ergibt ein Standbild (6). Statt Pilot gibt es eigene Messungen (7), es gibt keinen Fremdcode (8),
  und der Inhalt bleibt DOM (9).
- Die 90/10-Regel ist bewusst überschritten: Die Seite ist das Logo, Fabis ausdrücklicher Wunsch.

## Messung (21./22.12., lokal, Chrome headless auf der echten GPU, `docs/qa/v9/*.json`)

Messwege: `scripts/v9_measure.py <url> <out> shots|iou|drag|video|bg|fps|lcp|calm`.

| Punkt | Wert | Ziel |
|---|---|---|
| Ruhe-Silhouette gegen das SVG (IoU, Logo-Bereich + Rand, neutrale Lage, Wogen an), 1440×900 | **0,975** | ≥ 0,93 ✓ |
| dasselbe, 390×844 @3× | **0,947** | ≥ 0,93 ✓ |
| 3D-Dicke bei Neigung | sichtbar: `tilt-1440.jpg` (Gieren 0,38, Nicken −0,24) | ✓ |
| Zug durch das Logo (72 Schritte, 1,2 s): vom Körper gelöste Tropfen | API 3 von 10 mit sichtbarem Spalt; **im Bild 3 freie Stücke** am Zugende, nach 0,25 s und 0,5 s | ≥ 3 ✓ (knapp) |
| IoU nach dem Loslassen | 0,25 s 0,884 · 0,5 s 0,891 · 1,0 s 0,928 · **1,25 s 0,942** · 2,0 s 0,972 · **2,25 s 0,975 (= Ruhe, alle Tropfen daheim)** | ≥ 0,93 nach ≤ 3 s ✓ |
| MP4 des Zugs | `docs/qa/v9/drag.mp4`, 7,2 s, 1280 px, 329 KB | ≤ 10 s, ≤ 3 MB ✓ |
| Hintergrund ruht: zwei Bilder im Abstand von 2 s ohne Eingabe, Logo-Bereich maskiert | mittlere Helligkeit 10,205 → 10,204 (**0,0006 % der Skala**, relativ 0,016 %); je Pixel im Mittel 0,69 % (nur Korn) | < 1 % ✓ |
| Tiefe und Sog | `rest-1440.jpg`, `tilt-1440.jpg` | Urteil unten |
| fps 1440×900, Intel HD 530 (ANGLE D3D11), Ruhe/Schweben, Pixelverhältnis fest 1 | **59,9** (Median 16,7 ms) | ≥ 50 ✓ |
| fps 1440×900, 20 s Dauerzug (immer 10 Tropfen, schlechtester Fall), mit Anpassung | **49,3 / 48,7 / 48,8** bei fremder CPU-Last 42–100 % (iCloudDrive u. a.), Pixelverhältnis endet bei 0,8; vorher ohne Last mit fast gleichem Code 54,1–54,8 bei 1,0 | ≥ 50: **knapp verfehlt unter Last, nicht sauber belegt** |
| Handy-LCP 390×844 @3×, Slow 4G (400 kbit/s, 400 ms), CPU 4×, kalter Cache | **1712 / 1808 / 1740 ms**, LCP-Element = SVG-Logo; 155 KB bis 6 s; Quecksilber nach 6 s aktiv | ✓ |
| Breiten 320 / 390 / 1440 | kein waagrechter Überlauf, keine JS-Fehler oder -Warnungen | ✓ |
| Reduced Motion | Standbild, `interactive: false`, zwei Aufnahmen im Abstand von 800 ms identisch | ✓ |
| ohne WebGL | `mercury.js` nicht geladen, SVG sichtbar (Deckkraft 1) auf dem CSS-Universum, keine Fehler (`calm-no-webgl-a.jpg`) | ✓ |
| `npm run check` | 22/22 Tests, Build ok | ✓ |

Ein früher LCP-Lauf (21.12., Runde 1) hatte einen Ausreißer von 5740 ms bei sonst ~1,8 s. In den drei Läufen des
Auslieferungsstands trat er nicht auf. Der Grund ist ungeklärt; vermutlich Last auf der Maschine.

Bildzählung „frei“ = Zahl der zusammenhängenden Stücke der Körpermaske (≥ 20 px) minus die 8 Buchstaben in Ruhe. Das
ist streng: Tropfen, die sich in der Projektion mit einem Buchstaben oder einem anderen Tropfen überlappen, zählen
nicht.

## Blindurteil (frischer Claude-Unteragent je Runde, nur Fabis Wortlaut + Bilder, Kriterien vorab fest)

Kriterien vorab: wirkt wie Quecksilber · echter schwebender 3D-Körper · zerteilt sich und fließt zusammen ·
Universum mit Sog, aber ohne Bewegung · simpel und hochwertig · Logo intakt und lesbar.

| Runde | Quecksilber | 3D schwebend | zerteilt/fließt | Universum/Sog | simpel/hochwertig | Logo intakt |
|---|---|---|---|---|---|---|
| 1 | 6 | 7 | 5 | 4 | 7 | 8 |
| 2 | 5 | 6 | 6 | 4 | 7 | 9 |
| 3 | 5 | 7 | 6 | 6 | 7 | 8 |
| 4 | 5 | 6 | 6 | 4 | 7 | 8 |

Nachgebessert wurde zwischen den Runden:
- **nach 1:** weiche Mulden statt rauer Löcher, sichtbare Fäden, hellere große Spiegelung, Wogen in Ruhe, Universum
  zur Mitte dichter, glattes Profil (Höhenfeld statt variabler Rundung, weicher Radius-Deckel gegen den Knick an der
  O-Ecke)
- **nach 2:** ruhende Staubspirale zur Mitte, schwarzes Herz hinter den Buchstaben, Linsenring, Spiegelung ohne
  Lila-Stich, längere Fäden, flachere Mulden
- **nach 3:** breite weiche Lichtflächen statt dünner Kantenlinien, prozeduraler Himmel in der Spiegelung (keine
  Bänder), Tropfen unterschiedlicher Größe

**Ausgeliefert** ist Runde 4 mit dem Universum aus Runde 3 (Spirale 2,3, Stärke 0,27), weil es dort 6 statt 4 bekam.
Diese Kombination wurde als Ganzes nicht mehr beurteilt, weil die erlaubten 4 Runden aufgebraucht waren.

**Das Ziel ≥ 8 auf allen Kriterien ist nicht erreicht.** Erreicht sind nur „Logo intakt“ (8–9) und nahe dran
„simpel/hochwertig“ (7). Die Prüfer widersprechen sich teils: Runde 1 wollte die Spiegelung heller, Runde 2 dunkler
und kontrastreicher, Runde 4 wieder heller.

Offen, nach Wirkung sortiert:
1. **Quecksilber statt Chrom (5):** Alle vier Prüfer lesen das ruhende Logo als polierten Metallschlauch. Erst die
   Tropfen wirken wie Quecksilber. Ideen:
   - eine echte HDR-Umgebung mit wenigen großen, scharf begrenzten Lichtern und Reflexion nahe 1
   - ein flacheres, „gepooltes“ Profil statt runder Röhren
   - leichtes Durchhängen nach unten
2. **Universum (4–6):** Der Sog liest sich als „Rauchring“ oder „Photoshop-Strudel“. Am Desktop sieht man ihn kaum,
   am Handy zu wörtlich. Idee: echte Tiefenebenen mit Parallaxe (2–3 Sternschichten, Staub dazwischen) und eine
   Linsen-Vignette statt der Spirale.
3. **Zerteilen (6):** Während des Zugs wirkt die Oberfläche teils „blasig“. Bei der Rückkehr fehlen Dehnen und
   Ringwelle. Kurz können O und G über die Lücke verschmelzen, und Tropfen landen auf SPORTS. Abhilfe:
   - weniger und größere Verformungen
   - Tropfen von SPORTS und von der O/G-Lücke fernhalten
   - Ringwelle beim Wiedereintritt
4. **Schweben (6–7):** Der dunkle Rand des Körpers wirkt wie eine Platte. Es fehlt ein Licht oder Schein unter dem
   Körper, das ihn in den Raum hängt.
5. **fps unter Dauerzug** knapp unter 50 bei fremder Last. Bei Bedarf höchstens 8 Tropfen oder ein früherer Wechsel
   auf Pixelverhältnis 0,8 (bei Pixelverhältnis 1 am Desktop sichtbar weicher).

## Rollback

- Code: `git revert <v9-commit>` auf `feat/og-sports-web` stellt v8 (`8cd6674`) wieder her. Die v8-Datei `liquid.js`
  liegt unverändert im Repo.
- Vorschau-Worker: Kopie des v8-Stands unter `D:/TAGESFABRIK/og-rc22/worker/site-before-v9`. Zurück geht es so:
  `site` durch diese Kopie ersetzen und `wrangler deploy` aus `D:/TAGESFABRIK/og-rc22/worker` ausführen.
