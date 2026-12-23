# OG SPORTS v12: Abnahmekriterien (vor dem Bau festgelegt, 23.12.2026)

Fabi, 23.12.: „… wie so eine Lavalampenmäßig, wo du da so durchglitschen kannst. Es fließt immer wieder schön zusammen.
Es muss so richtig geile Textur haben … lavamäßig sich immer bewegen. Das darf nicht so zusammensticken, alles ist ein
Logo, sondern es muss ein bisschen freier sein … jeder Part für sich fertig … und dann halt schön über das Logo wieder
zurück.“

Diese Datei wird vor der ersten Zeile Code committet und danach nur um Messwerte ergänzt. Die Schwellen bleiben.

## A Masse

| # | Kriterium | Messung | Schwelle |
|---|---|---|---|
| A1 | Viele unabhängige Körper | Zahl der getrennten Stücke im Bild, 30 s ohne Eingabe, jede Sekunde | Median ≥ 4, und die Zahl ändert sich (teilen/verschmelzen) mindestens 6-mal |
| A2 | Lebt ohne Maus | mittlere Änderung der Silhouette zwischen Bildern im Abstand von 2 s | ≥ 8 % der Körperfläche |
| A3 | Nicht geschleift | kleinste Silhouetten-Differenz zwischen Bild t0 und allen Bildern von t0+10 s bis t0+90 s | ≥ 15 % der Körperfläche |
| A4 | Reagiert sofort | Zeit vom Zeigerereignis bis zur ersten messbaren Verformung | < 100 ms |
| A5 | Man gleitet durch | Körperanteil in einem Kreis um den Zeiger (r = 60 px) während der Fahrt gegen vorher | sinkt um ≥ 60 % |
| A6 | Fließt zusammen | Zeit, bis die Lücke nach dem Durchfahren wieder zu ≥ 80 % gefüllt ist | 1,5 bis 3 s |
| A7 | Tippen wirkt eigen | Klick ohne Bewegung ändert das Bild anders als Schweben (eigene Reaktion, danach zurück) | sichtbar, nach ≤ 4 s beruhigt |
| A8 | Kein Logo im Normalzustand | IoU der Silhouette gegen das OG-Zeichen, 60 s ohne Eingabe | nie > 0,45 |
| A9 | Logo-Moment echt | IoU gegen das offizielle SVG im Logo-Moment | ≥ 0,85, danach löst es sich wieder |

## B Seite

| # | Kriterium | Schwelle |
|---|---|---|
| B1 | Bildrate, 20 s mit Bewegung, 1440×900, Intel HD 530 **und** GTX 970 | Mittel ≥ 50 fps |
| B2 | Handy 375×812 @3×, CPU 4×, Slow 4G, erstes sinnvolles Bild (LCP) | < 2,5 s |
| B3 | Breiten 320 / 375 / 768 / 1440 | kein waagrechter Überlauf, keine JS-Fehler |
| B4 | Lesbarkeit: Kontrast der Texte gegen das hellste Bild dahinter | ≥ 4,5 : 1 (große Titel ≥ 3 : 1), gemessen am gerenderten Bild |
| B5 | Reduced Motion und ohne WebGL | gutes Standbild, alle Texte da, keine Schleife |
| B6 | Tests und Build | `npm run check` grün |

## C Blindurteil

Je Runde ein frischer Agent (Modell fable). Er bekommt nur Fabis Wortlaut und Bildfolgen aus Videos: v12 und drei
Referenzen, ohne Hinweis, welche Folge von uns ist. Noten 1–10 für Spaß, Textur, Lebendigkeit, Freiheit, Lesbarkeit.
Ziel: je ≥ 8. Höchstens 4 Runden. Wird das Ziel verfehlt, steht hier, woran es liegt.
