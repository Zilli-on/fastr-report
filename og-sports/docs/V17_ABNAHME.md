# OG SPORTS v17: Abnahmekriterien (vor dem Bau festgelegt, 25.12.2026)

Fabi zu v16, 25.12., diktiert: „Sehr cool mit dem Logo. Jetzt muss es nur noch viel mehr Liquid sein, das wirklich dann auch weg, also auch nicht mehr die Struktur hält. […]
es kann ruhig dann immer verschwimmen und wieder zusammenfließen. […] mehr Liquid und mehr Lavalampen und Feeling sein, sonst ist es schon perfekt. […]
also das Logo könnte ein bisschen kleiner sein vom Kometen.“

Diese Datei wird vor der ersten Zeile Code committet und danach nur um Messwerte ergänzt. Die Schwellen bleiben. Höchstens 5 Runden.
Aufgehoben sind aus v16: C1 (Schwerpunkt), C2 (unberührter Buchstabe), C3 (1,5 s), C4 (nichts löst sich), C10, C11 (lesbar).

## A Fließen: Bildfolgen, selbst angesehen (390x844 Finger, 1440x900 Maus, mindestens 10 Bilder je Sekunde, jeweils bis zur Ruhe)

Folgen: langsamer Wisch, schneller Wisch, Kreisen, 2 s Halten, zwei Finger (nur Handy).

| # | Kriterium | Schwelle |
|---|---|---|
| A1 | abreißender Faden sichtbar | mindestens 1 |
| A2 | abgelöste Tropfen | mehrere (mindestens 3 zugleich in einer Folge), rund |
| A3 | zwei Tropfen verschmelzen | sichtbar |
| A4 | Rückfluss ohne Einrasten | größte Änderung der Fläche zwischen zwei Bildern in der letzten Sekunde vor der Ruhe höchstens 1 % der Logofläche, dazu angesehen |
| A5 | Dauer vom Loslassen bis IoU ≥ 0,99 | Richtwert 3 bis 6 s |
| A6 | Erneutes Hineinfahren während des Rückflusses | kein Sprung: außerhalb von 200 Einheiten um den Finger ändert sich die Fläche nicht stärker als ohne Finger |
| A7 | Menge | sichtbare Fläche bleibt in jeder Folge zwischen 80 % und 125 % der Ruhefläche |
| A8 | Flüssigkeitsgefühl, Lavalampe, Silber | je ≥ 8 von 10, Selbsturteil mit Begründung; Silber nicht schlechter als v16 (Bildpaar) |

## B Ruhe und Grenzen

| # | Kriterium | Schwelle |
|---|---|---|
| B1 | Ruheform gegen v16 nach jeder Folge und nach 30 s wildem Wischen | IoU ≥ 0,99, keine losen Reste |
| B2 | Masse im Bild | in keinem Bild berührt sie den Bildrand |
| B3 | Ruhebild | Bildpaar mit v16 nebeneinander ohne sichtbaren Unterschied |
| B4 | Komet | Radius 25 bis 30 % kleiner (Handy und Maus), Form und Farbe gleich, Schweife ragen über 44 px Fingerabdruck hinaus |

## C Bestand

| # | Kriterium | Schwelle |
|---|---|---|
| C1 | Scrollen, auch beim wilden Wischen | 0 px |
| C2 | Ebenen, Texte, Impressum, DE/EN, ohne JavaScript, ruhige Bewegung, ohne WebGL 2 (`scripts/v16/ebenen.py`) | 0 Mängel |
| C3 | Reaktion | im ersten Bild nach der Berührung |
| C4 | Bildrate gegen v16, abwechselnd auf beiden Grafikkarten | höchstens 5 % schlechter |
| C5 | Schwache Geräte | Auflösung geht von selbst zurück |
| C6 | iPhone-tauglich | WebGL 2, keine Erweiterung nötig, die v16 nicht schon brauchte; WebKit nur als Näherung |
| C7 | Tests, Build, JS-Fehler, noindex, live per SHA gleich | grün, 0, ja, ja |
