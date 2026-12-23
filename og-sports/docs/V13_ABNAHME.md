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
