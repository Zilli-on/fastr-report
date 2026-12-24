# OG SPORTS v15: Abnahmekriterien (vor dem Bau festgelegt, 24.12.2026)

Fabi zu v14, 24.12. vormittags: „als erstes bei OG Sports das Icon, das ist noch das Falsche. Das ist noch das alte Icon. Es gibt ja schon das
neue mit den 2 Schweifen hinten, ja. Da bitte macht das richtige Icon. Genau, und ja, genau, tu noch das Logo noch weiter optimieren. Sieht
ja so nicht perfekt aus.“

Diese Datei wird vor der ersten Zeile Code committet und danach nur um Messwerte ergänzt. Die Schwellen bleiben.

## I Icon (ersetzt K1 bis K3 aus v14, K4 bis K7 gelten weiter)

Vorlage: `OG-FASTR/Portal-Rekonstruktion_v1.0_2026-09-23/icon/primary/og-fastr-icon-lime.svg`. Farbe der Seite: Lime `#E3FF23`.

| # | Kriterium | Messung | Schwelle |
|---|---|---|---|
| I1 | Form | vom Browser gezeichneter Zeiger in Ruhe, Flamme auf Mittelstellung, gegen die SVG | IoU ≥ 0,97 |
| I2 | Bleibt beim Flackern das Icon | dasselbe, 40 Bilder mit laufender Flamme in Ruhe, ohne Teilchen | kleinster Wert ≥ 0,85 |
| I3 | Zeigerspitze = Kopfmitte | wie K2 | 0 px gegen die letzte gemeldete Mausposition |
| I4 | Blind erkannt | frischer Agent ohne Hinweis beschreibt den Zeiger, in Ruhe und in Bewegung | nennt einen runden Kopf mit zwei Schweifen |
| I5 | Beide Schweife leben und verlieren Teilchen | Bildfolge, selbst angesehen | ja |
| I6 | Altes Zeichen nirgends mehr | Suche in allen ausgelieferten Dateien, Bilder angesehen | 0 geladene Fundstellen |

## L Logo

| # | Kriterium | Messung | Schwelle |
|---|---|---|---|
| L1 | Sauberer Schnitt | fünf Schnitte: waagrecht, schräg (links oben nach rechts Mitte), senkrecht, schnell, Zickzack. Je mindestens 10 Zwischenbilder | jedes Bild selbst angesehen: keine Falte, kein Zipfel |
| L2 | Keine dünnen Reste | Anteil der OG-Fläche, der eine Öffnung mit Radius 1/8 Strichstärke nicht übersteht, in jedem Bild aus L1 | ≤ 3 % |
| L3 | O und G bleiben lesbar | Bilder aus L1, selbst angesehen; dazu ein frischer Leser auf drei Bildern mitten im Schnitt | nennt O und G |
| L4 | SPORTS fest | Silhouette der kleinen Buchstaben in der Ebene des Logos, in jedem Bild aus L1 gegen Ruhe | 0 px. Die gemeinsame Drehung des ganzen Logos zur Maus bleibt und zählt nicht |
| L5 | Noten | frischer Agent je Runde, nur Fabis Wortlaut und Bildfolgen, höchstens 4 Runden | Silber ≥ 8, Dichte ≥ 7, 3D ≥ 8 |
| L6 | Besser als v14 | gleiche Schnitte in v14 und v15, Reihenfolge verdeckt, zwei frische Agenten | beide wählen v15 |
| L7 | Handy | Breite des Logos bei 375 px; oberes Drittel | ≥ 92 % der Breite; oberes Drittel nicht leer, selbst angesehen |

## B Bestand

Aus v13 / v14 mit denselben Werkzeugen: IoU in Ruhe ≥ 0,85 und nicht unter v14 (0,916) minus 0,01. Schnitt ≥ 80 % offen an 5 Stellen, wieder da
nach 0,5 bis 3 s, auch am Handy. Bildrate und Tests nicht schlechter als v14 (HD 530 59,7, GTX 970 58,2 fps; 26 Tests; Toleranz 2 fps, Fremdlast
wird vermerkt). 375 / 820 / 1440 ohne Überlauf, keine JS-Fehler, Kontrast ≥ 4,5 : 1. S1 (kein Violett) und S2 (tiefe Spiegelungen).
noindex in Header und Meta.

---

## Messwerte (Endstand, 24.12.2026)

Werkzeuge: `scripts/v15/icon.py`, `schnitte.py`, `offen.py`; unverändert `scripts/v14/zeiger.py`, `farbe.py`, `scripts/v13/masse.py`, `seite.py`,
`scripts/v12/fps.py`. Der Rechner lief dabei unter Fremdlast (CPU bis 100 %).

| # | Ergebnis | Erfüllt |
|---|---|---|
| I1 / I2 | IoU 0,993; beim Flackern kleinster Wert 0,926, Mittel 0,942 | ja |
| I3 | 239 von 239 Bildern mit 0 px | ja |
| I4 | „ein ausgefüllter, kreisrunder Kopf und zwei Schweife“ (ein Bild mit Ruhe und Bewegung) | ja |
| I5 / I6 | angesehen. Das alte Zeichen steckte nur in `comet.js`; Knöpfe, FASTR-Teil, Standbild und Browser-Symbol hatten es nie | ja |
| L1 | 60 Bilder angesehen. Enden rund, keine Wurst. **Aber:** beim schnellen Streifschnitt und im Zickzack bleiben im oberen G-Balken kurz Kerben | **teilweise** |
| L2 | höchstens 0,4 %. Das Maß trennt nicht: v14 hatte dieselben Werte | ja, ohne Aussage |
| L3 | Runde 4: in einem Bild „OG“, in zweien „OCS“ und „OE“. Das O hält, das G verliert beim Durchschneiden kurz seine Form | **nein** |
| L4 | 0 px in allen 60 Bildern (v14: bis 10.254 veränderte Pixel) | ja |
| L5 | Silber 7, Dichte 7, 3D 7,5 | **nur Dichte** |
| L6 | beide wählen v15 (93 % und 90 %), Schnitte 8 gegen 2. Ein Juror fand das ruhende Silber von v14 etwas edler (8 gegen 7) | ja |
| L7 | 94 % der Breite; oberes Drittel hat Logo-Oberkante und Lampenlicht, angesehen | ja |
| Form | IoU in Ruhe 0,958 (v14 0,916), kleinster Wert in 60 s 0,947, Handy 0,951 / 0,944 | ja |
| Schnitt offen | 100 %, Desktop und Handy je 5 von 5 | ja |
| Wieder da | nach altem Maß 0,1 bis 0,8 s, **verfehlt** (Handy 0,4 bis 0,9). Der schmale Schnitt senkt die IoU kaum noch unter 95 %. Direkt gemessen (`offen.py`) ist der Spalt nach 0,9 bis 1,1 s halb zu | **nein, nach altem Maß** |
| Bildrate | HD 530 59,9 fps, GTX 970 59,7 fps, volle Auflösung. Ein früherer HD-530-Lauf hatte einen einzelnen Hänger von 19,7 s, in 4 Wiederholungen nicht mehr. Ursache nicht belegt | ja |
| Seite | 320 / 375 / 820 / 1440: 0 px Überlauf, 0 Fehler. Kleinster Kontrast 11,5 : 1. LCP gedrosselt 0,70 / 0,74 s, CLS 0 | ja |
| S1 / S2 | Chroma 0,9 / 2,6, L* 18 und 98 | ja |
| K4 bis K7, Laden | wie v14; hängt die Datei, steht das Standbild nach 7,4 s | ja |
| Tests | 26 von 26, Build grün | ja |

**Live:** 20 von 20 Dateien per SHA gleich, noindex in Header und Meta, 4 von 4 Aufrufen starten die Masse (2,3 bis 3,0 s), 0 Fehler, HD 530 59,9 fps, GTX 970 59,6 fps.

## Blindurteil (je Runde ein frischer Agent)

Die Juroren waren ein anderes Modell als in v14 (dort fable). Die Noten sind darum nicht direkt vergleichbar, der verdeckte Vergleich L6 schon.

| Runde | Silber | Dichte | 3D | Schnitte | Danach geändert |
|---|---|---|---|---|---|
| 1 | 7 | 7 | 7,5 | 5 | helleres Licht, unterer Strich wird nicht mehr gequetscht, Schnitt länger offen |
| 2 | 7 | 7 | 7,5 | 5 | schmalerer Schnitt, weniger Verbiegen, SPORTS glatter, feinere Oberfläche |
| 3 | 7 | 7 | 7,5 | 5,5 | ältere Schnitte schließen zuerst, Spitzlichter gedämpft |
| 4 | **7** | **7** | **7,5** | **6** | nur noch: Zeiger über Links durchsichtiger |

Woran es liegt: Die Spiegelung besteht aus parallelen Streifen, weil jeder Strich gleich breit ist. An der inneren G-Spitze ist die Kante körnig. SPORTS wirkt
wie ein anderes Material. Alle Urteile beruhen auf Einzelbildern, keiner hat die Bewegung gesehen.
