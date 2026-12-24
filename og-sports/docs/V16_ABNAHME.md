# OG SPORTS v16: Abnahmekriterien (vor dem Bau festgelegt, 24.12.2026)

Fabi zu v15, 24.12., 13:45, diktiert: „es fühlt sich auch noch nicht vom Handling, also wenn ich mit dem Finger drüber fahre, das Logo verschiebt sich alles […]
das sollte eigentlich eher statisch in der Mitte bleiben. Also statisch im Sinne von, dass es sich halt jetzt nicht löst oder verschieben lässt. […] das soll ja nicht
scrollable sein, sondern es soll ja schön in der Mitte bleiben als eine Seite.“

Diese Datei wird vor der ersten Zeile Code committet und danach nur um Messwerte ergänzt. Die Schwellen bleiben.

Formate, alle mit echten Browser-Eingaben (Touch über CDP `Input.dispatchTouchEvent`, Maus über CDP, laufende Seite ohne `?capture`):
Finger 375x667, 390x760, 390x844, 430x932, 820x1180, quer 844x390. Maus 1440x900, 1920x1080.

## A Feste Seite

| # | Kriterium | Messung | Schwelle |
|---|---|---|---|
| A1 | Kein Scrollen | 20 verschiedene Wischer je Format (alle Richtungen, vom Rand, schnell, langsam), dazu Mausrad und Tasten am PC; nach jedem Bild `scrollX/Y` und Verschiebung von `visualViewport` | immer 0 |
| A2 | Eine Seite | `scrollHeight` = `innerHeight`, `scrollWidth` = `innerWidth`, für Dokument und Body | Differenz 0 |
| A3 | Logo in der Mitte | Mitte der gemessenen Logo-Fläche (OG und SPORTS) gegen die Mitte der sichtbaren Fläche, x und y | je ≤ 2 px |
| A4 | Zeile | „Own Greatness.“ mittig direkt unter dem Logo, überlappt nichts | ≤ 2 px seitlich, 0 Überlappung |
| A5 | Drehen des Geräts, Höhe ändert sich | Fenstergröße wechseln (Adressleiste −80 px, hoch → quer → hoch) | A2 und A3 gelten danach wieder |
| A6 | Zwei-Finger-Zoom | Spreizen auf dem Logo | Zoom geht oder ist offen als „geht nicht“ gemeldet |

Auslegung zu A3: Der Brief nennt einmal „Logo genau in der Mitte“, einmal „Mitte des Bereichs aus Logo und Zeile“. Beides zugleich geht nicht. Gemessen wird das Logo allein,
weil Fabi genau das sagt; die Zeile hängt darunter.

## B Inhalte

| # | Kriterium | Messung | Schwelle |
|---|---|---|---|
| B1 | Alle Texte da | jeder sichtbare Text (deutsch und englisch) der fünf alten Abschnitte, der Fußzeile und der Dialoge aus Commit 4534bcc wird in v16 gesucht | 100 %, wörtlich |
| B2 | Erreichbar | jede Ebene mit einem Tipp offen, mit Knopf, Escape und Tipp daneben zu; Fokus kehrt zum Auslöser zurück, bleibt innen, Ebene hat einen Namen | ja, automatisch geprüft |
| B3 | Impressum | Tipps von der Startansicht aus | 1 |
| B4 | Langer Text | scrollt nur innerhalb der Ebene, die Seite dahinter bleibt bei 0; 320 px Breite ohne Überlauf | ja |
| B5 | Ohne JavaScript, ruhige Bewegung, kein WebGL 2 | Texte und Impressum sichtbar, Standbild an derselben Stelle | ja |

## C Fingergefühl

Vergleichsform ist das Logo zur selben Zeit ohne Finger.

| # | Kriterium | Messung | Schwelle |
|---|---|---|---|
| C1 | Verankert | Schwerpunkt der Logo-Fläche in jedem Bild von: schnell, langsam, 5 s halten, kreisen, zwei Finger, über den Rand | ≤ 1 % der Logobreite |
| C2 | Unberührter Buchstabe steht | O schneiden, G messen, und umgekehrt: Kanten links, rechts, oben, unten und Schwerpunkt; SPORTS immer | ≤ 2 px |
| C3 | Fließt zurück | nach dem Loslassen IoU gegen die Vergleichsform, auch nach 30 s wildem Wischen | ≥ 0,99 nach höchstens 1,5 s |
| C4 | Nichts löst sich | Schnittspuren angesehen, dazu freie Inseln der OG-Fläche unter 1,5 % der Fläche in jedem Bild | 0 |
| C5 | Sofort da | Bilder vom Eintreffen der Berührung bis zur ersten sichtbaren Änderung am Finger | ≤ 2 Bilder |
| C6 | Kein Sprung beim Aufsetzen | erste Änderung liegt am Finger; stärkste Änderung zwischen zwei Folgebildern außerhalb von 60 Einheiten um den Finger | IoU dort ≥ 0,995 |
| C7 | Genau unter dem Finger | Mitte der ersten Öffnung gegen den Berührungspunkt, 9 Stellen | ≤ 3 px |
| C8 | Komet | Kopf am Berührungspunkt, Schweife ragen über einen Fingerabdruck von 44 px hinaus, angesehen | ja |
| C9 | Kein Markieren, kein Menü | 1,5 s lang drücken: `getSelection()` leer, `contextmenu` unterbunden | ja |
| C10 | Schnitt schmal | Breite des offenen Spalts quer zum O-Strich (71 Einheiten) | 12 bis 30 Einheiten, ganz durch |
| C11 | „OG“ lesbar | 10 Schnitte im ungünstigsten Bild | ≥ 8 von 10. Ein blinder Leser ist hier nicht möglich: Selbsturteil |
| C12 | Bildrate | `scripts/v12/fps.py`, HD 530 und GTX 970 | nicht schlechter als v15 (59,9 / 59,7) minus 2 |

## D Look (zweite Etappe)

Selbsturteil an Bildern, streng, höchstens 5 Runden: Silber ≥ 8, Dichte ≥ 7, 3D ≥ 8, Schnitte ≥ 8. SPORTS mit derselben Tiefe wie OG. Innere G-Spitze sauber.
Handyfläche ausgewogen, unten nicht leer. Eine zweite Auslieferung nur, wenn sie im direkten Vergleich mit der ersten besser ist.

## E Bestand

Tests und Build grün, 0 JS-Fehler, Kontrast der Texte ≥ 4,5 : 1, kein Violett, Lime nur bei FASTR, Icon IoU ≥ 0,97, noindex in Header und Meta, live per SHA gleich.
Safari ist nicht prüfbar. WebKit von Playwright (Windows) ist nur eine Näherung und wird so gemeldet.

Ausgeliefert wird, wenn A, B und C bestanden sind.
