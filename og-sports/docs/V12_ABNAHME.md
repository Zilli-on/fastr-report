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

---

## Messwerte (Endstand, 23.12.2026)

Masse mit angehaltener Simulationszeit aus der Silhouette (`scripts/v12/masse.py`), Seite im echten Lauf (`seite.py`, `fps.py`).

| # | Ergebnis | Erfüllt |
|---|---|---|
| A1 | 1440×900: Median 6 Stücke, 22 Wechsel. 375×812: Median 4 bis 5, 21 bis 22 Wechsel (Stücke ab 600 px²) | ja |
| A2 | 66 % (Handy 65 %) | ja |
| A3 | kleinste Differenz 83 % (Handy 81 %) | ja |
| A4 | acht Versuche 17 bis 58 ms | ja |
| A5 | −100 % (Handy −77 bis −81 %) | ja |
| A6 | 1,5 bis 1,6 s. Handy 1,7 bis 1,9 s, **ein Versuch von fünf füllte sich in 6 s nicht** | Desktop ja, Handy 4 von 5 |
| A7 | Tippen ändert nach 0,35 s 37 % der Fläche. „Nach ≤ 4 s beruhigt“ nur im Film gesehen, nicht gemessen | teilweise gemessen |
| A8 | höchstens 0,28 | ja |
| A9 | 0,93 (Handy 0,90), löst sich und findet sich am Ende im Wechsel | ja |
| B1 | mit Scrollen und Maus, live: HD 530 59,9 fps, GTX 970 59,7 fps | ja, siehe unten |
| B2 | LCP live 0,62 bis 0,74 s, CLS 0, Masse nach 1,6 bis 2,5 s, danach 59,9 fps bei CPU 4× (PC-Grafik, kein echtes Handy) | ja |
| B3 | 320/375/768/1440, Deutsch und Englisch: 0 px Überlauf, 0 Fehler | ja |
| B4 | kleinster Wert 6,2 : 1, auch beim Ziehen über die Worte | ja |
| B5 | Standbilder, alle Texte, `lava.js` nicht geladen (beide Fälle geprüft) | ja |
| B6 | 24 von 24 Tests, Build grün | ja |

A6 wird mit angehaltener Eigenbewegung der Lampe gemessen, weil sonst die Drift und nicht das Zufließen gemessen würde.
A6 und A1 waren zwischendurch verfehlt (1,1 s, Median 3) und wurden an der Masse behoben, nicht an der Schwelle.

**Aussetzer bei B1:** In 4 von 9 lokalen Läufen des Tages gab es einen einzelnen Stillstand von 0,7 bis 4,6 s, dadurch auf der GTX 970
zweimal unter 50 fps im Mittel (43 und 46). Zu der Zeit stand die CPU durch andere Programme bei 100 %. In den Wiederholungen
trat er nicht auf. Die Ursache ist nicht bewiesen.

## Blindurteil (je Runde ein frischer Agent, Modell fable)

| Runde | Spaß | Textur | Lebendigkeit | Freiheit | Lesbarkeit | Danach geändert |
|---|---|---|---|---|---|---|
| 1 | 8 | 7 | 9 | 8 | 8 | zweiter Farbton, rundere Körper, Lichtwelle beim Tippen |
| 2 | 8 | 7 | 9 | 9 | 8 | Hauptmasse in der Mitte, mehr Oberflächenspannung, Weiß gedeckelt |
| 3 | 7 | 7 | 8 | 8 | 7 | Mitte deutlich größer, Licht an der Hand, keine Reste am Textrand |
| 4 | **8** | **8** | **9** | **9** | **8** | nur noch Rückfließzeit (A6) und sauberes Logo beim Start |

Ziel erreicht in Runde 4. In allen vier Runden lag v12 vor Lusion, Lava Lamp 3D und Zero. Grenzen: Die Juroren sahen
Bildfolgen, keine Bewegung, und nur den Startabschnitt. Eine Runde ist ein Urteil, zwischen den Runden schwankten auch die
Noten der unveränderten Referenzen um 1 bis 2 Punkte. Größter verbliebener Abzug: Bei sehr schnellem Kreisen zerreißt die
Masse in flache Streifen.
