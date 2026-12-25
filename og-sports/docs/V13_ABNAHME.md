# OG SPORTS v13: Abnahmekriterien (vor dem Bau festgelegt, 24.12.2026)

Fabi zu v12, 23.12.: „ok ja das liquid ist schon cool jetzt mehr in nem 3D look etwas mehr density und es soll das OG
sports logo formen aber trotzdem so durchtrennbar und woblig bleiben wie lava, die schrift own greatness sollte klein und
dezent wie immer zentral drunter stehen nur das OG Sports darf liquid sein“

Diese Datei wird vor der ersten Zeile Code committet und danach nur um Messwerte ergänzt. Die Schwellen bleiben.

## A Masse

| # | Kriterium | Messung | Schwelle |
|---|---|---|---|
| A1 | Logo in Ruhe lesbar | frischer Agent ohne Vorwissen liest das Bild, 16:9 und 9:16 | nennt „OG SPORTS“, beide Formate |
| A2 | Form ist das offizielle Zeichen | IoU der Silhouette (frontal, in Ruhe) gegen das offizielle SVG | ≥ 0,85 |
| A3 | Schnitt ist offen | ein gerader Strich quer durch das O: Masseanteil im Streifen (Breite = halbe Strichstärke des O) 0,1 s nach dem Strich, gegen vorher | sinkt um ≥ 80 % |
| A4 | Fließt zurück | Zeit nach dem Strich, bis die IoU wieder ≥ 95 % ihres Ruhewerts hat | ≤ 3 s, und nicht unter 0,5 s (der Schnitt soll zu sehen sein) |
| A5 | Handy | A3 und A4 auf 375×812, fünf Striche an fünf Stellen | 5 von 5 |
| A6 | Keine flachen Streifen | 4 s schnelles Kreisen: Anteil der sichtbaren Fläche, der eine morphologische Öffnung (Radius = 1/8 Strichstärke des O) nicht übersteht, in OG | im Mittel ≤ 8 % |
| A7 | Lebt ohne Maus | mittlere Änderung des Bildes in der Logofläche im Abstand von 2 s, dabei A2 in jedem Bild | sichtbar im Film, IoU nie < 0,80 |
| A8 | Dreht sich mit | Bild bei Maus ganz links gegen ganz rechts | sichtbare Seitenflächen und Verdeckung, selbst angesehen |

## B Seite

| # | Kriterium | Schwelle |
|---|---|---|
| B1 | Bildrate, 20 s mit Bewegung, 1440×900, Intel HD 530 **und** GTX 970 | Mittel ≥ 50 fps (Fremdlast wird vermerkt und der Lauf wiederholt) |
| B2 | „Own Greatness“ klein, zentriert unter dem Logo, normaler Text | Mitte weicht ≤ 2 px von der Logomitte ab, Kontrast ≥ 4,5 : 1 am gerenderten Bild |
| B3 | Breiten 375 / 820 / 1440 | kein waagrechter Überlauf, keine JS-Fehler |
| B4 | Übrige Texte, Kontrast | ≥ 4,5 : 1 (große Titel ≥ 3 : 1) |
| B5 | Reduced Motion und ohne WebGL | gutes Standbild mit Logo, alle Texte, keine Schleife |
| B6 | Tests und Build | `npm run check` grün |
| B7 | noindex | im Header **und** als Meta, live geprüft |

## C Blindurteil

Je Runde ein frischer Agent. Er bekommt nur Fabis Wortlaut und Bildfolgen. Noten 1–10 für 3D-Eindruck, Dichte, Spaß,
Lesbarkeit. Ziel: je ≥ 8. Höchstens 4 Runden. Wird das Ziel verfehlt, steht hier, woran es liegt.

---

## Messwerte (Endstand, 24.12.2026)

Masse in Simulationszeit aus der Silhouette (`scripts/v13/masse.py`), Seite mit `seite.py`, Bildrate mit `../v12/fps.py`.

| # | Ergebnis | Erfüllt |
|---|---|---|
| A1 | frischer Leser: „OG SPORTS“ in beiden Formaten. Sicherheit „OG“ 85 % (16:9) und 78 % (9:16), „SPORTS“ 97 % und 93 % | ja |
| A2 | IoU 0,899 (Handy 0,901) | ja |
| A3 | 100 % offen, 5 von 5 | ja |
| A4 | 0,9 s | ja |
| A5 | Handy 5 von 5: 100 % offen, nach 0,9 bis 1,1 s zurück | ja |
| A6 | 0,2 % (höchstens 0,4 %) | ja |
| A7 | kleinste IoU in 60 s 0,887 (Handy 0,888), Seegang in Film und Echtzeit angesehen | ja |
| A8 | Seitenflächen und Verdeckung sichtbar, selbst angesehen | ja |
| B1 | mit Scrollen und Maus je 2 Läufe: HD 530 59,1 / 59,1 fps, GTX 970 59,9 / 59,8 fps. Unter Fremdlast (CPU 70 bis 99 %). Die HD 530 senkt dafür selbst die Auflösung auf 0,8 | ja |
| B2 | Mitte auf 0,0 px, 16,8 bis 20,9 px groß, Kontrast 14,8 : 1, mit darübergezogener Masse 11,6 : 1 | ja |
| B3 | 375 / 820 / 1440: 0 px, 0 Fehler. 320 (nicht verlangt): 2 px über den Rand, wird abgeschnitten, kein Scrollen | ja |
| B4 | kleinster Wert 11,6 : 1 | ja |
| B5 | beide Fassungen angesehen. Dabei gefunden und behoben: Das Standbild verdeckte am Desktop den Claim | ja |
| B6 | 24 von 24 Tests, Build grün | ja |
| B7 | live geprüft: Header `x-robots-tag: noindex, nofollow` und Meta `noindex,nofollow,noarchive` | ja |

Handy gedrosselt (Slow 4G, CPU 4×, Zwischenstand Runde 3): LCP 0,75 bis 0,94 s, CLS 0, Masse nach 2,2 bis 2,5 s, danach 48 bis 51 fps.

**Live (nach der Auslieferung):** alle 19 Dateien per SHA gleich, HD 530 54,5 und 59,3 fps, GTX 970 59,9 fps, LCP 0,62 bis 0,72 s. Der allererste
Aufruf direkt nach dem Ausliefern kam in 30 s nicht bis zur Masse, danach 30 von 30 ohne Fehler. Ursache nicht bewiesen.

A2 war im ersten Lauf mit 0,847 verfehlt. Geändert wurde die Masse (weniger Seegang), nicht die Schwelle.

## Blindurteil (je Runde ein frischer Agent, Modell fable): Ziel verfehlt

| Runde | 3D | Dichte | Spaß | Lesbarkeit | Danach geändert |
|---|---|---|---|---|---|
| 1 | 6 | 5 | 6 | 7 | abgerissene Masse wird rund, mehr Wölbung, größere Beulen, SPORTS heller |
| 2 | 6,5 | 4,5 | 6 | 7,5 | opaker Körper statt Gel, enger Schatten, SPORTS steifer, Rühren knetet |
| 3 | 6 | 5 | 7 | 8 | kurze Leine, Mindeststärke, lange Lichtbänder, Kontaktschatten, dunklerer Kern |
| 4 | **7** | **6** | **7** | **8** | nur noch Standbild und Claim der ruhigen Fassung |

Nur die Lesbarkeit erreicht 8. Woran es liegt: Zieht man **längs** durch einen Strich, bleiben zwei schmale Hälften stehen, und das wirkt
dünn. Die Lichtbänder sind schmale Linien statt breiter Flächen, dadurch wirkt der Körper wie ein Ballon. Grenzen: Die Juroren sahen
21 Einzelbilder, keine Bewegung. Zwischen den Runden schwanken Einzelurteile um etwa einen Punkt.
