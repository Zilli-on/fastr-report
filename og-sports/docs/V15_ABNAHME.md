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
