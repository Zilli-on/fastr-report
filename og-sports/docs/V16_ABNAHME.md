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

---

## Messwerte (Endstand, 24.12.2026)

Werkzeuge: `scripts/v16/finger.py`, `ebenen.py`, `kruemel.py`, `bilder.py`; unverändert `scripts/v12/fps.py`. Chrome ohne Fenster, der Rechner lief unter Fremdlast. Alle Werte sind der schlechteste
Wert über die acht Formate.

| # | Ergebnis | Erfüllt |
|---|---|---|
| A1 / A2 | 20 Wischer, Mausrad, Tasten und 30 s wildes Wischen: Verschiebung 0 px, Seite genau so groß wie das Fenster | ja |
| A3 | höchstens 1,0 px seitlich, 0,25 px in der Höhe | ja |
| A4 / A5 | Zeile mittig, überlappt nichts; nach 80 px weniger Höhe und nach dem Drehen wieder in der Mitte | ja |
| A6 | Zwei-Finger-Zoom geht, je nach Format 2- bis 5-fach, und geht zurück auf 1 | ja |
| B1 / B2 | alle 39 Textpaare wörtlich da; jede Ebene mit einem Tipp offen, auf drei Wegen zu, Fokus zurück, 0 Mängel auf 6 Formaten in beiden Sprachen | ja |
| B3 / B4 | Impressum ein Tipp; ab 320 px kein Überlauf, langer Text scrollt nur in der Ebene | ja |
| B5 | ohne JavaScript, mit ruhiger Bewegung, ohne WebGL 2: Texte da, Standbild an derselben Stelle | ja |
| C1 | Schwerpunkt wandert höchstens 0,77 % der Breite | ja |
| C2 | unberührter Buchstabe höchstens 1,0 px, SPORTS 0 px | ja |
| C3 | wieder deckungsgleich nach höchstens 0,49 s; nach 30 s wildem Wischen IoU mindestens 0,997 | ja |
| C4 | live 0 lose Stücke; dazu `kruemel.py`: 0 in 720 simulierten Bildern (375x667 und 1440x900) | ja |
| C5 | Reaktion im 1. Bild nach der Berührung, 9 von 9 Stellen, alle Touch-Formate | ja |
| C6 / C7 | außerhalb nichts verändert; Öffnung höchstens 1,3 px neben dem Berührungspunkt | ja |
| C8 | angesehen: Kopf am Finger, Schweife etwa 60 px lang, also über eine Fingerkuppe hinaus | ja |
| C9 | keine Auswahl, kein Menü nach 1,5 s Drücken | ja |
| C10 | Spalt 16 bis 25 Einheiten von 71, ganz durch | ja |
| C11 | 10 von 10 Schnitten lesbar, am Handy und am PC. **Selbsturteil**, kein blinder Leser | ja, ungeprüft durch Dritte |
| C12 | v15 und v16 abwechselnd, je 3 Läufe zu 30 s, **CPU des Rechners dabei auf 100 % durch andere Prozesse**: HD 530 beide 59,2 bis 59,9 fps, GTX 970 beide 59,7 bis 59,9 fps, v16 immer in voller Auflösung | ja |
| E | 28 von 28 Tests, Build grün, 0 JS-Fehler, kleinster Kontrast 5,6 : 1 | ja |

Die acht Formate liefen mit der Look-Fassung. Danach wurde am PC die Oberfläche etwas gröber gerechnet (für die Bildrate) und vor dem Schließen einer Ebene einmal frisch gezeichnet.
Gegenprobe damit auf 390x760, 1440x900 und 1920x1080, dazu alle Ebenen: bestanden, 0 Mängel.

**Verlorener Grafikkontext:** Unter Volllast entzieht der Rechner Chrome manchmal die Grafik, v15 und v16 gleich oft (HD 530, je 2 von 3 Läufen am 24.12. abends; am 25.12. in 12 Läufen nie).
Das erklärt vermutlich auch den Hänger von 19,7 s bei v15. v15 blieb danach beim Standbild, v16 startet das Logo von selbst neu (gemessen nach 2,6 s).
Ein Abnahmelauf (390x844) fiel in so eine Lücke und wurde wiederholt.

**Safari:** WebKit 26 von Playwright unter Windows (nur eine Näherung) zeigt Logo, Ebenen und Texte richtig, 0 Mängel. Es rechnet dort ohne Grafikkarte mit 1 bis 2 Bildern je Sekunde,
sagt also nichts über Tempo und Gefühl am iPhone. Zurück-Wischen vom Rand, Gummiband und Adressleiste kann nur ein echtes iPhone zeigen.

## Look: Selbsturteil je Runde (keine Blindjury möglich)

| Runde | Silber | Dichte | 3D | Schnitte | Danach geändert |
|---|---|---|---|---|---|
| 1 (Etappe 1, ausgeliefert) | 7 | 7 | 7 | 8 | SPORTS als voller Körper, Fensterstreben, Spiegelung im Boden |
| 2 | 7 | 7,5 | 8 | 8 | Streben und Spiegelung wieder weg; dunklerer Raum, Rand aus der SVG-Deckung, weicher Schatten, Bodenlicht |
| 3 | 7,5 | 7,5 | 8 | 8 | feinere Oberfläche, SPORTS am Handy ruhiger poliert, dünne Kanten sicher getroffen |
| 4 (Endstand) | **8** | **7,5** | **8** | **8** | drei Blicke je Randpixel |

Rest, der auffällt, wenn man stark vergrößert: Die untere Kante der inneren G-Spitze hat am Handyformat noch eine feine Punktlinie.
