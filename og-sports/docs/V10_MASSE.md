# OG SPORTS v10: Das Logo als zähe, dicke Masse, ein Spruch (22.12.2026)

Anlass (Fabi zu v9, 22.12. ~00:55, Spracheingabe, gekürzt): „… es ploppt so weg. Ich habe gemeint, das soll so wie so
eine Masse sein … mehr bewegt sein, wie ein bisschen so eine Schlange … wir sticken zu Own Greatness … lavamäßig …
mitziehen quasi, aber dann wieder zurückfließen … zu wenig dickflüssig, es muss mehr massig sein … der 3D-Effekt mir
auch zu wenig … ein bisschen weiter auch noch im Hintergrund, aber sonst ist schon geil.“

## Was sich gegenüber v9 ändert

- **Ein Spruch.** Nur noch „Own Greatness.“: Claim, `<title>`, `og:title`, DE/EN. „Original Grind“ ist aus der Seite,
  aus `CLAUDE.md` und aus der gültigen Art Direction raus (dort als Geschichte markiert). Die alten Rundenberichte
  (V5–V9, NEXT-*) bleiben unverändert als Protokoll. Ein Test verbietet „Original Grind“ in `index.html`.
- **Keine Tropfen mehr.** Das Zerteilen aus v9 ist ganz entfernt. Stattdessen verbiegt der Zeiger den Raum um sich
  (Domain-Warp):
  - Die Verschiebung ist eine glatte Gauß-Glocke und bleibt unter 1,65 σ. Damit ist die Abbildung umkehrbar eindeutig.
    Die Masse kann sich dehnen, ausbeulen und dünner werden, aber **nicht reißen, nicht tropfen und keine zwei
    Buchstaben verschmelzen**. Das ist eine Eigenschaft der Mathematik, kein Tuning.
  - **Mitziehen:** Fährt man durch OG, packt der Zeiger die Masse („Grab“). Sie folgt kritisch gedämpft mit rund
    0,25 s Verzug und einer Gummigrenze (tanh) bis 1,45 σ, mit σ = 130 SVG-Einheiten.
  - Zieht man darüber hinaus weiter, lässt sie los und **fließt unterdämpft zurück** (ω 3,1, ζ 0,42). Das ist langsam,
    mit leichtem Nachschwingen, sichtbar bis etwa 3 s.
  - **Zuneigen:** Schwebt die Maus nahe am OG, wölbt sich die Masse träge zu ihr hin.
  - Wo gezogen wird, beult der Körper zum Betrachter aus.
- **SPORTS wird nie gezogen.** OG und SPORTS haben getrennte Distanzfelder (Textur-Kanal A = SPORTS). Nur OG wird
  verbogen, SPORTS wiegt bloß leise als eine Zeile mit.
- **Schlange in Ruhe.** Eine langsame Wanderwelle läuft von links nach rechts durch OG:
  - Amplitude 13 Einheiten, Wellenlänge ~430, eine Periode ~5 s
  - die Dicke atmet mit
  - OG bleibt lesbar, die O/G-Lücke bleibt offen (die Welle ist vertikal)
- **Dicker Körper.** Das Profil ist tiefer als breit (Faktor 1,45). Der Kantenradius wurde von 42 auf 58 erhöht,
  breite Stellen wölben sich um 24 statt 9 Einheiten auf, und die Kontur ist 3 Einheiten fetter (stumpfere Spitzen).
- **Licht.** Die Lichter sind breiter und weicher, die Spiegelung schwächer, dazu kommen diffuses Licht (dichtes
  Material statt nur Spiegel), Umgebungsverdeckung in Falten und eine kühle Kante von oben.
- **Im Raum.** Der Körper wirft einen weichen Schatten in den Nebel und ein schwaches Licht unter sich. Er sitzt weiter
  hinten: Desktop 44 vw statt 90 vw (1440: 634 px), Handy 74 vw statt 96 vw (390: 289 px).
- **Universum.** Unverändert (Fabi: „sonst ist schon geil“). Weil das Logo kleiner ist, sieht man mehr davon.

## Gate `/canvas-ui-check` (22.12., vor dem Bau)

```
CANVAS-UI CHECK — liquid / liquid-object (Canvas UI) in og-sports/hero
  1. purpose ......... yes — Fabis ausdrücklicher Wunsch, der Effekt ist die Marke
  2. CSS enough? ..... no — 3D-Körper, Domain-Warp und Raymarching brauchen einen Shader
  3. brand fit ....... OG SPORTS, kein Registry-Profil; Obergrenze selbst gesetzt: ein Effekt, Seite = Logo
  4. perf/conversion . gering, gemessen (unten)
  5. mobile .......... Registry: liquid/liquid-object „unsupported“
  6. reduced motion .. disable (Policy) → Standbild
  7. tested .......... nicht pilotiert (nicht vendored)
  8. license ......... MIT + Commons Clause; Portieren verboten
  9. semantics ....... ja, h1 mit SVG-<img>, Canvas aria-hidden
 10. registry ........ liquid / liquid-object = EXPERIMENTAL, context nur showcase
HARD STOPS: EXPERIMENTAL, Kontext hero nicht erlaubt, kein Mobil-Fallback
VERDICT: DO NOT USE (Canvas-UI-Bausteine)
```

Folge wie in v8 und v9: Es gibt keinen Baustein und keine Portierung, der Effekt ist eigener Code (`site/mercury.js`).
Die zehn Fragen gelten für ihn trotzdem; er erfüllt sie wie in V9 beschrieben.

Vorbilder, nur gelesen, kein Code übernommen:
- Metaball-Lavalampen: [geoffmyers/lava-lamp](https://github.com/geoffmyers/lava-lamp),
  [mysimulator Lava Lamp 3D](https://www.mysimulator.uk/relaxing-visuals/lava-lamp-webgl/)
- Domain-Warp für zähes Wogen: [wogl academy, Liquid Metal](https://academy.wogl.io/learn/domain-warp/liquid-metal)
- viskose Zeiger-Verdrängung: [liquidGL](https://github.com/naughtyduk/liquidGL)

Gewählt ist der Domain-Warp und nicht Metaballs, weil Metaballs genau das Abreißen und Verschmelzen erzeugen, das Fabi
nicht will.

## Messung (22.12., lokal, Chrome headless auf der echten GPU; `scripts/v10_measure.py`, Ergebnisse `docs/qa/v10/`)

| Punkt | Wert | Ziel |
|---|---|---|
| Nichts reißt, nichts verschmilzt: Zahl der Körperstücke im Bild während Zug und bis 3 s danach | **immer 8 = Ruhe** (Abweichung 0, Runden 1–4) | 0 ✓ |
| Zugweite (API) während des Zugs | bis **148 SVG-Einheiten** (≈ 47 % der Logohöhe) | sichtbar ✓ |
| Rückfluss (größte Restauslenkung nach dem Loslassen) | 0,25 s 125 · 0,5 s 60 · 1,0 s 30 · 1,5 s 20 · 2,0 s 5 · **3,0 s 1,5** | langsam, mit Nachschwingen ✓ |
| fps 1440×900, Intel HD 530, 20 s Dauerzug (6 Grabs + Zuneigen) | **59,9** (p5 59,5, schlechtestes Bild 17,6 ms) bei Pixelverhältnis 1. Fremde CPU-Last kurz vor dem Lauf 77 % | ≥ 50 ✓ |
| Handy-LCP 390×844 @3×, Slow 4G, CPU 4×, kalter Cache | **1728 / 1992 / 1840 ms**, LCP-Element SVG-Logo, 158 KB bis 6 s | < 2,5 s ✓ |
| Breiten 320 / 390 / 1440 | Überlauf 0, keine JS-Fehler/-Warnungen | ✓ |
| Hintergrund ruht (2 s ohne Eingabe, Logo maskiert) | Mittelwert ändert sich um 0,0014 % der Skala; je Pixel 0,68 % (Korn) | < 1 % ✓ |
| Reduced Motion | Standbild, `interactive: false`, zwei Aufnahmen 800 ms auseinander identisch | ✓ |
| ohne WebGL | `mercury.js` lädt nicht, SVG sichtbar auf dem CSS-Universum, keine Fehler | ✓ |
| `npm run check` | 22/22 Tests, Build ok | ✓ |
| MP4 | `docs/qa/v10/drag.mp4` (Runde 4): 7,7 s, 196 KB, Schweben → Zug → Maus über dem O → Rückfluss | ✓ |

Die Silhouetten-IoU gegen das SVG ist in v10 kein Ziel mehr: Die Welle verschiebt OG in Ruhe absichtlich. In Runde 1,
mit halber Welle, lag sie bei 0,86.

## Blindurteil (frischer Unteragent je Runde, nur Fabis Wortlaut + Bilder, Kriterien vorab fest)

| Runde | 1 kein Ploppen, zieht mit | 2 zäh, massig | 3 lebendig in Ruhe | 4 3D-Körper, weiter hinten | 5 ein Spruch | 6 Universum |
|---|---|---|---|---|---|---|
| 1 | 7 | 6 | 6 | 5 | 10 | 8 |
| 2 | 6 | 6 | 5 | 5 | 10 | 8 |
| 3 | 7 | 6 | 6 | 6 | 10 | 8 |
| 4 (ausgeliefert) | 7 | 6 | 5 | 6 | 10 | 8 |

Nachgebessert wurde zwischen den Runden:
- **nach 1:** stärkerer Zug, breitere Lichter, doppelte Welle, Logo kleiner
- **nach 2:** OG und SPORTS getrennt (SPORTS wird nie gezogen); Zuneigen zur schwebenden Maus; Schatten im Raum;
  hellere Flanken
- **nach 3:** σ 130 und Reichweite 1,45 σ; kürzere Welle, damit sie innerhalb des O als S-Kurve sichtbar ist; SPORTS
  wiegt nur leise als Zeile; dichteres Material (diffus statt nur Spiegel); weniger dunkler Saum

**Das Ziel ≥ 8 bei den Kriterien 1–4 ist nicht erreicht.** Erreicht sind die Kriterien 5 (10), 6 (8) und 7 (alle
Technikwerte). Die Prüfer sehen nur Standbilder: Das Schlängeln (3) und das zähe Mitziehen (1) sind Bewegung und auf
Einzelbildern schwer zu beurteilen. Ab Runde 3 nennt jeder Prüfer das aber ausdrücklich selbst als Einschränkung. Ehrlich
offen, nach Wirkung:
1. **Massig statt Schlauch (6):** Der Körper liest sich noch als „aufgeblasener Chromschlauch“ oder „Gummiring“. Die
   Glanzlichter laufen als Kantenstreifen, und am Rand sitzt ein flacher, dunkler Saum. Die Flanken bei streifendem
   Blick sind dunkel, das wirkt wie eine Platte. Nächster Schritt: Profil bis zur Silhouette rund führen (kein flacher
   Sockel) und Lichter flächig über die Wölbung legen.
2. **Schlängeln (5–6):** Die Welle sieht auf Standbildern zu klein aus. Größer geht nur auf Kosten der Lesbarkeit. Das
   muss Fabi am echten Bildschirm entscheiden.
3. **Zug (7):** Beim schnellen Durchziehen wird zeitweise das ganze O gestreckt statt einer runden Beule an der
   Mausstelle. Abhilfe wäre ein kleineres σ beim Ziehen und ein größeres beim Zuneigen.
4. **Weiter hinten (6):** 44 vw; ein Prüfer wollte 35–40 %. Fabi sagte „ein bisschen“, deshalb bewusst nicht kleiner.

## Live (22.12.)

- Der Worker `og-sports-preview` läuft in Version `659283e8-156b-4384-ad8f-3901eefa27fc`.
- Header: 200, `x-robots-tag: noindex, nofollow`, `mercury.js` als `text/javascript`.
- `/`, `mercury.js`, `styles.css`, `script.js` und das SVG sind byte-gleich mit dem Repo (SHA-256).
- Echter Mauszug im Headless-Chrome (CDP-Eingaben, ohne Mess-Haken), `docs/qa/v10/live/`:
  - Zug bis 178 Einheiten, nach 4 s zurück auf 0,1
  - 59,9 fps, Überlauf 0, keine Fehler, Titel und Claim „Own Greatness.“
- Beim starken Zug wird die O/G-Lücke schmal (`live-drag.jpg`), sie schließt sich aber nicht.

## Rollback

- Code: `git revert <v10-commit>` auf `feat/og-sports-web` stellt v9 (`2c6507b`) wieder her.
- Vorschau-Worker: Kopie des v9-Stands unter `D:/TAGESFABRIK/og-rc22/worker/site-before-v10`. Zurück geht es so:
  `site` durch diese Kopie ersetzen und `wrangler deploy` aus `D:/TAGESFABRIK/og-rc22/worker` ausführen.
