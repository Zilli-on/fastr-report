# OG SPORTS v11: Liquid-Logo-Intro (22.12.2026)

Anlass (Fabi, 22.12. ~01:50): Video-Vorbild für „liquid logo“ — ein dicker, glänzender Strom fließt spiralförmig
entlang einer Bahn, gießt sich zusammen und formt das Logo; dunkles, stark spiegelndes Material mit Kupfer/Chrom auf
Schwarz (eine echte Fluid-Simulation, offline gerendert). Weiter gültig aus v9/v10: „wie so eine Masse … wie eine
Schlange … lebendig … lavamäßig … mitziehen … zurückfließen … mehr massig … 3D-Effekt … schön dick geformtes Logo …
ein bisschen weiter im Hintergrund“. Claim nur „Own Greatness.“.

Das Vorbild-Video und sein Kontaktbogen sind fremdes Material und liegen **nur lokal** (nicht im Repo).

## Was die Seite jetzt tut

1. **Intro (5,5 s):** Ein dicker Kupfer-Chrom-Strom kommt aus der Tiefe, windet sich in 2,2 Spiralwindungen auf den
   Betrachter zu und läuft ins O. Er umrundet das O, setzt über ins G und umrundet es. Die Buchstaben steigen dabei
   aus dem Strom nach vorn und schwellen zur Kissenform auf. SPORTS tropft zuletzt von links nach rechts aus der
   Masse nach unten. Die Kamera schwenkt in derselben Zeit aus einer Dreiviertelansicht (34° seitlich, 18° von oben,
   nah) in die Frontale. Das zeigt den Körper in 3D und endet genau auf der Logo-Position der Seite.
2. **Danach (Loop, 4 s, nahtlos):** Das Logo steht als zähe, glänzende Masse. Eine langsame Welle läuft durch OG
   (Tiefe ±7 cm bei 66 cm Körpertiefe, Dicke ±5 %). SPORTS bleibt still. Das letzte Intro-Bild ist Bild 0 des Loops.
3. **Mitziehen (Hinweis der Leitstelle, nach Fabis Wort aus v9/v10):** Auf dem Loop liegt eine eigene WebGL-Verzerrung
   (`site/film-warp.js`, keine Bibliothek). Fährt die Maus durch OG, packt sie die Masse und zieht sie mit etwa 0,25 s
   Verzug und einer Gummigrenze von 1,45 σ mit. Lässt sie los (oder wird sie zu weit weggezogen), fließt die Masse
   unterdämpft zurück (ω 3,1, ζ 0,42), mit leichtem Nachschwingen. Am Handy geht das mit dem Finger, losgelassen wird
   beim Abheben. Die Verschiebung ist eine Gauß-Glocke unter 1,65 σ, das Bild reißt und faltet nicht. **SPORTS wird
   nie gezogen** (die Glocke ist unterhalb der OG-Grundlinie ausgeblendet). Ohne WebGL läuft der Loop einfach.
4. **Universum:** wie v10, gezeichnet von `mercury.js`, jetzt nur noch das Universum (`body: false`, Standbild). Der
   Film liegt im Screen-Blend darüber: Schwarz ist durchsichtig, das Kupfer leuchtet ins Universum.
5. **Fallbacks:** Reduced Motion zeigt das letzte Bild als Standbild, kein Video. Verweigert der Browser Autoplay
   (z. B. Stromsparmodus), kommt ebenfalls das Standbild. Lädt nichts (Fehler oder > 7 s), kommt das SVG-Logo zurück.
   Ohne JavaScript ist das SVG-Logo nach 3,5 s sichtbar (CSS-Animation), ohne Bewegungswunsch sofort. Das SVG bleibt
   im `h1` der barrierefreie Name.

## Wie das Intro entsteht (alles gratis und lokal, Skripte in `scripts/v11/`)

- **Kein Mantaflow.** Ein FLIP-Bake läuft in Blender auf der CPU (Stunden), und eine freie Flüssigkeit formt kein
  Logo, sie würde nur an einem Effektor kleben. Stattdessen gibt es einen gesteuerten Partikelstrom, der als **eine**
  Oberfläche gerendert wird. Das ist die Metaball-Variante aus dem Auftrag.
- **Körper (`gen_points.py`):** Das SVG wird gerastert, dazu der Randabstand d (EDT). Die Kugeln liegen auf
  Iso-Konturen von d (Abstand 1,6 cm entlang der Kontur, Radius = d, höchstens 33 cm). Dazu kommen Grat-Punkte für
  dünne Striche und ein grobes Innenraster. Die Vereinigung dieser Kugeln ist genau die Logo-Silhouette mit einer
  runden Kissenkante von 33 cm Radius. Körpertiefe 66 cm bei 216 cm OG-Höhe, also „dick“. 40 941 Punkte.
- **Führung:** 3D-Spirale (2,2 Windungen, aus 9 m Tiefe), dann die Mittellinie des O (aus Winkelklassen der Punkte),
  ein Übergang, dann die Mittellinie des G. SPORTS hat eine eigene Tropfbewegung.
- **Fläche (`liquid_scene.py`, Blender 4.5):** In jedem Bild werden die Punktlagen in eine Punktwolke geschrieben.
  Geometry Nodes rechnen *Points to SDF Grid* (echte Vereinigung, Voxel 1,4 cm), dann *Grid to Mesh*, dann einen
  leichten Smooth-Modifier. Der Strom besteht aus 640 gleichmäßig verteilten Kugeln (das ergibt eine glatte Röhre).
- **Material und Licht:** Principled, metallisch, dunkles Kupfer (0,17/0,085/0,045), Rauheit 0,2, Klarlack 0,9.
  Licht: ein großer warmer Key, ein kühles Rim, ein Glanzlicht und ein weicher Welt-Verlauf, der nur in Spiegelungen
  sichtbar ist (die Kamera sieht reines Schwarz).
- **Render:** Cycles CUDA auf der GTX 970, 32 Samples + OIDN, AgX Punchy, 1920×1080, 24 fps. 228 Bilder (Intro 0–132,
  Loop 132–227), ~24 s pro Bild, je Runde ~1,6 h.
- **Schnitte (`encode.sh`):** Desktop 1920×1080, Handy quadratisch 720×720 (Mittelausschnitt 1080², das Logo füllt
  80 %). Je WebM (VP9) + MP4 (H.264, faststart), dazu je ein Standbild (JPG). Die Logobreite im Film wurde am letzten
  Bild gemessen: 45,0 % der Bildbreite, mittig, Seitenverhältnis 0,2708 (SVG 0,2708). Die Seite setzt die Filmbox
  deshalb so, dass das gerenderte Logo exakt auf der Box des SVG liegt.

Dateigrößen (Runde 2, ausgeliefert):

| Datei | Desktop 1920×1080 | Handy 720×720 |
|---|---|---|
| Intro 5,5 s WebM (VP9) / MP4 (H.264) | 638 KB / 737 KB | 203 KB / 156 KB |
| Loop 4 s WebM / MP4 | 205 KB / 307 KB | 49 KB / 38 KB |
| Standbild JPG | 57 KB | 25 KB |

Das Handy lädt Intro + Loop als WebM mit 252 KB (Ziel < 3 MB). Der Loop wird erst geladen, wenn das Intro läuft.

## Runden

| Runde | Änderung | Ergebnis |
|---|---|---|
| Teststand 1–4 | Fog-Volume aus Punkten, Streifenlichter | kopfstehend, Kies-Optik, dünn; Ursachen einzeln behoben |
| Teststand 5–9 | Strom als gleichmäßige Kugelreihe, SDF-Vereinigung, weiches Weltlicht, Kontur-Abtastung | glatt, dick, glänzend |
| Render 1 | volle Sequenz | gut; Schwäche: beim Aufschwellen ~1 s eine Reibeisen-Struktur (Kugeln wachsen einzeln) |
| Render 2 (ausgeliefert) | Buchstaben steigen als Ganzes aus dem Strom nach vorn statt Kugel für Kugel zu wachsen | Reibeisen weg |

Die Streifen in den Teststand-Bildern kamen von rechteckigen Streifenlichtern in der Spiegelung, nicht vom Netz. Die
Rippen kamen vom Punktgitter (Zeilen) und sind seit der Kontur-Abtastung weg.

## Ehrlicher Vergleich mit dem Vorbild (Kontaktbogen der eigenen Bilder neben dem des Vorbilds, nur lokal)

| Merkmal | Vorbild | v11 | Urteil |
|---|---|---|---|
| dick | breites, dickes Band | runder Strom mit 88–114 cm Durchmesser bei 216 cm Logohöhe, Buchstaben 66 cm tief | ja |
| glänzend | dunkles Chrom, Kupfer- und weiße Glanzlichter, hoher Kontrast | glattes Kupfer-Metall mit Klarlack, weiche Spiegelungen | ja, aber kupferlastiger und weniger Kontrast/Weiß als das Vorbild |
| eine Masse | eine zusammenhängende Flüssigkeit | Strom und Buchstaben sind eine Oberfläche (SDF-Vereinigung), nichts reißt ab | ja |
| fließt wie im Vorbild | Spiralbahn, echte Simulation mit Oberflächendetail | 3D-Spirale aus der Tiefe, der Strom umrundet O und G, SPORTS tropft | teilweise: die Bahn ja, aber es gibt keine Spritzer, Rinnsale oder Oberflächenwellen einer echten Simulation; die Buchstaben steigen aus dem Strom, statt sich aus ihm zu füllen |
| 3D | Kamera nah am Körper, starke Perspektive | Kamera schwenkt aus 34°/18° in die Frontale | ja im Intro; das stehende Logo ist frontal (nötig für die Deckung mit der Seite) |

Weitere Schwächen: Die Spitzen des G (Pfeilspitze, Querbalken) werden als Kissen zu dünnen Nadeln. SPORTS hat kleine
Kanten-Artefakte, die man aber nur bei 100 % sieht.

## Messung (lokal gebaut, Chrome headless auf der echten GPU; `scripts/v11_measure.py`, Ergebnisse `docs/qa/v11/`)

| Punkt | lokal (`docs/qa/v11/local/`) | live (`docs/qa/v11/live/`) | Ziel |
|---|---|---|---|
| Film spielt, Wechsel Intro → Loop, Loop über die Verzerrung | ja, 1440 und 390 | ja, 1440 und 390 | ✓ |
| Überlauf 1440 / 390 | 0 / 0 | 0 / 0 | ✓ |
| JS-Fehler/-Warnungen | 0 | 0 | ✓ |
| Reduced Motion | Standbild, kein Video, 0 Fehler | ebenso | ✓ |
| Mitziehen Desktop (Maus) | Zug 94 px; danach 0,25 s 55 · 0,5 s 8 · 1 s 22 (Nachschwingen) · 2 s 5 · 3 s 1 | 93 / 69 / 24 / 21 / 4 / 1 | ✓ |
| Mitziehen Handy 390 (Touch, CPU 4×) | Zug 42 px, nach 3 s 0,4; 57–59 fps | ebenso, 59,9 fps | flüssig ✓ (*) |
| fps der Verzerrung 1440 | 59,9 | 59,9 | ✓ |
| Handy-LCP 390×844 @3×, Slow 4G, CPU 4×, kalter Cache | 3,7 / 4,0 / 3,7 s (Intro-Film) | 5,3 / 6,1 / 5,3 s (Loop-Film) | **< 2,5 s verfehlt** |
| `npm run check` | 23/23 Tests, Build ok | – | ✓ |

(*) Die Handy-Werte stammen aus Headless-Chrome mit Touch-Emulation und 4-facher CPU-Drossel auf der Grafik dieses
PCs, nicht von einem echten Telefon.

**LCP, ehrlich:** Seit v11 ist der Film das größte Element. Chrome zählt Videobilder, aber erst ein Bild mit Inhalt;
das schwarze Anfangsbild zählt nicht. Bei 400 kbit/s braucht das Handy-Intro (203 KB) allein ~4 s. v10 lag mit
dem SVG bei 1,7–2,0 s. Abhilfe wäre ein noch kleineres Handy-Intro (z. B. 480 px), auf Kosten der Schärfe. Das ist
nicht gemacht, weil Render-Qualität Vorrang hatte.

## Live

- Worker `og-sports-preview`, Version `a23e21b3-c99e-4ebf-8b7d-a9cde439c9cc`, https://og-sports-preview.fdambock.workers.dev
- Header: 200, `x-robots-tag: noindex, nofollow`, Videos als `video/webm`.
- `index.html`, `script.js`, `styles.css`, `film-warp.js`, `mercury.js` und das Desktop-Intro sind byte-gleich mit dem
  Repo (SHA-256).

## Rollback

- Code: `git revert <v11-commit>` auf `feat/og-sports-web` stellt v10 (`b205f33`) wieder her.
- Vorschau-Worker: Die Kopie des v10-Stands liegt unter `D:/TAGESFABRIK/og-rc22/worker/site-before-v11`. Zum
  Zurückgehen `site` durch diese Kopie ersetzen und `wrangler deploy` aus `D:/TAGESFABRIK/og-rc22/worker` ausführen.
- Render-Quellen (`.blend`, Punktwolke, Einzelbilder) liegen außerhalb des Repos unter
  `C:/Users/Fabien/og-sports-sources/v11-liquid/`.
