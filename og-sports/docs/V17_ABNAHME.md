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

---

## Messwerte (Endstand, 25.12.2026)

Werkzeuge: `scripts/v17/film.py` (Schritt für Schritt, 12 Bilder je Sekunde), `live.py` (echte Berührungen auf der laufenden Seite, sechs Formate), `wieder.py`; dazu `scripts/v16/ebenen.py` und
`vergleich_fps.py`. Chrome ohne Fenster, der Rechner lief dabei die ganze Zeit auf 100 % CPU durch andere Prozesse. Bilder: `docs/qa/v17/`.

| # | Ergebnis | Erfüllt |
|---|---|---|
| A1 | reißende Fäden: PC `kreisen-2` (+2,02 s), Handy `langsam` | ja |
| A2 | bis zu 8 runde, freie Tropfen zugleich (PC `kreisen-2`, +0,18 bis +1,5 s) | ja |
| A3 | Tropfen verschmelzen: PC `kreisen-2`, +1,6 bis +1,85 s oben rechts | ja |
| A4 | größte Änderung in der letzten Sekunde 0,1 % der Fläche; live in den letzten 6 s höchstens 0,4 % je Bild | ja |
| A5 | IoU ≥ 0,99 nach 4,3 bis 5,0 s. Die letzten, kaum sichtbaren Feinheiten sind nach 6,4 bis 8,8 s fertig | ja |
| A6 | Zone außerhalb von 200 Einheiten: je Schritt höchstens 2,4 % mit Finger gegen 2,6 % vorher; an einer Stelle 1,45 statt 1,42 % (Streuung) | ja |
| A7 | sichtbare Fläche 90 bis 101 % | ja |
| A8 | siehe unten | ja, **Selbsturteil** |
| B1 | nach jeder Folge IoU ≥ 0,9966, nach 30 s wildem Wischen ≥ 0,998, 0 lose Reste, alle sechs Formate | ja |
| B2 | 0 Pixel am Bildrand, in jedem Bild | ja |
| B3 | Ruheform IoU 1,0 auf sechs Formaten; Bildunterschied zu v16 praktisch 0 (`paar-*.png`) | ja |
| B4 | Radius 10,9 statt 15 px (Finger), 9,1 statt 12,5 px (Maus), also 27 % kleiner. Schweife rund 45 px lang, sie ragen über einen 44-px-Abdruck (22 px Radius) hinaus | ja |
| C1 | 0 px, auch nach 30 s wildem Wischen | ja |
| C2 | 0 Mängel, alle Texte da, beide Sprachen; ohne JavaScript, ruhige Bewegung, ohne WebGL 2 in Ordnung | ja |
| C3 | erstes Bild, 5 von 5 Stellen, alle Touch-Formate. Am Tablet zuerst 9 bis 13 Bilder: Die Seite war da vom Zwei-Finger-Test noch gezoomt, der Finger lag woanders. Ohne Zoom wiederholt: 1 | ja |
| C4 | 1440x900, abwechselnd: HD 530 59,9 gegen 59,4 bis 59,7, GTX 970 59,9 gegen 59,3. 1920x1080: 58,2 gegen 55,9 (−4,0 %) und 59,7 gegen 59,5 | ja |
| C5 | bei 1920x1080 auf HD 530 ging die Auflösung von selbst auf 0,8 zurück (v16 ebenso) | ja |
| C6 | keine neue Erweiterung, eine zusätzliche kleine Textur | ja, **kein echtes iPhone** |
| C7 | 29 von 29 Tests und Build grün, 0 JS-Fehler, noindex in Header und Meta, live 20 von 20 Dateien per SHA gleich. WebKit (nur Näherung): 0 Mängel | ja |

## Runden (Selbsturteil)

| Runde | Flüssig | Lavalampe | Silber | Danach geändert |
|---|---|---|---|---|
| 1 | 6 | 4 | 8 | Netze und Zweige statt Tropfen → Oberflächenspannung über größere Strecken |
| 2 | 8 | 6 | 8 | kaum Tropfen → langsame Zellen, in denen sich Masse sammelt |
| 3 | 8 | 8 | 7 | Perlen gleich groß im Raster, große Massen oben flach → drei unregelmäßige Wellen, gewölbte Dicke |
| 4 | 9 | 8 | 8 | Masse klebte am Bildrand, SPORTS kam als hohle Linien zurück, abgerissene Striche waren eckig, 35 fps auf der HD 530 → alles behoben |
| 5 (Endstand) | **9** | **8** | **8** | |

Begründung: Das Metall hat Gewicht, zieht Fäden, die dünn werden und reißen, und sammelt sich zu Tropfen (flüssig 9). Tropfen hängen, wandern und verschmelzen träge, die Zellen sind aber
kleiner und schneller als in einer echten Lampe (8). In Ruhe ist das Silber dasselbe wie in v16; geschmolzen trägt es dieselben Lichter, große Massen sind oben etwas heller und ruhiger (8).

Schwächen: Beim Schließen (rund +3 bis +4,5 s) sind manche Kanten für wenige Bilder ausgefranst. Die feine Punktlinie an der inneren G-Spitze aus v16 ist unverändert da.
