# OG SPORTS v14: Abnahmekriterien (vor dem Bau festgelegt, 24.12.2026)

Fabi zu v13, 24.12.: „das sieht schon viel, viel besser aus. Ich hätte es nur jetzt gerne nicht in so einem Violett, sondern […] in so einem
edlen, glänzenden Silber […] es wäre noch cool, wenn die Maus quasi unser Kometen-Logo wäre von FASTR […] so ein bisschen hinten so wie
eine Lavalampe, die Kometenteilchen quasi immer so leicht weg. So wie bei einer Flamme ein bisschen wegzünden […] die zwei
Kometenschwänze quasi. […] sonst passt es eigentlich sehr, sehr gut.“

Diese Datei wird vor der ersten Zeile Code committet und danach nur um Messwerte ergänzt. Die Schwellen bleiben.
Form, Verhalten, Texte und Aufbau von v13 sind abgenommen und bleiben.

## A Masse und Seite: alles aus v13 gilt weiter

A1 bis A8 und B1 bis B7 aus `V13_ABNAHME.md` mit denselben Schwellen und Werkzeugen (unter anderem: Logo blind lesbar in 16:9 und 9:16,
IoU ≥ 0,85, Schnitt ≥ 80 % offen an 5 Stellen, zurück in 0,5 bis 3 s, Streifen ≤ 8 %, ≥ 50 fps auf HD 530 und GTX 970, kein Überlauf bei
375 / 820 / 1440, kein JS-Fehler, Kontrast ≥ 4,5 : 1, Tests grün, noindex in Header und Meta).

## S Silber

| # | Kriterium | Messung | Schwelle |
|---|---|---|---|
| S1 | Kein Violett | mittlere und 99-%-Sättigung (Lab-Chroma) in Masse und Hintergrund, ohne Zeiger und ohne FASTR-Knopf | Mittel ≤ 4, 99 % ≤ 8 |
| S2 | Tiefe Spiegelungen | Helligkeit L* in der Logofläche in Ruhe: 5-%- und 95-%-Wert | ≤ 25 und ≥ 85 |

## K Komet

| # | Kriterium | Messung | Schwelle |
|---|---|---|---|
| K1 | Echte Form | Kontur gegen `FASTR_Comet_Symbol.webp` | IoU ≥ 0,97 |
| K2 | Kopf ist die Zeigerspitze | gezeichneter Kopf gegen die letzte Mausposition, je Bild in echter Bewegung | ≤ 1 Bild |
| K3 | Schweife hängen nach, lösen sich in Teilchen, flackern in Ruhe | Bildfolge, selbst angesehen | alle drei sichtbar |
| K4 | Knöpfe und Links reagieren, Text darunter lesbar | Bild an jedem Knopf und Link | sichtbar, lesbar |
| K5 | Eingabefelder: normaler Textzeiger, kein Komet. Fokusrahmen wie in v13 | berechneter Stil + Bild | ja |
| K6 | Reduced Motion, ohne WebGL: normaler Mauszeiger | berechneter Stil | ja |
| K7 | Handy: Komet unter dem Finger beim Ziehen, verglüht danach | echte Touch-Ereignisse, Bildfolge | nach ≤ 1,5 s weg |

## L Laden

L1: Startet die Masse nicht (Datei hängt, Fehler, sehr langsames Übersetzen), steht nach höchstens 8 s das Standbild. Mit abgefangener
Anfrage geprüft. Ursache des einmaligen Nichtladens gesucht und das Ergebnis hier vermerkt, auch wenn es „nicht bewiesen“ heißt.

## C Blindurteil

Je Runde ein frischer Agent, nur Fabis Wortlaut und Bildfolgen. „Material wirkt wie edles Silber“ ≥ 8, Dichte ≥ 7, 3D ≥ 8. Ein zweiter Agent
ohne jeden Hinweis sagt frei, was der Zeiger ist: „Komet“ (oder gleichbedeutend). Höchstens 4 Runden, danach steht hier, woran es liegt.

---

## Messwerte (Endstand, 24.12.2026)

Werkzeuge: `scripts/v14/zeiger.py`, `farbe.py`, dazu unverändert `scripts/v13/masse.py`, `seite.py`, `scripts/v12/fps.py`. Der Rechner war dabei
durchgehend unter Fremdlast (CPU bis 100 %).

| # | Ergebnis | Erfüllt |
|---|---|---|
| A1 | frischer Leser: „OG SPORTS“ in beiden Formaten. „OG“ 85 % (16:9) und 80 % (9:16), „SPORTS“ 98 % und 95 % | ja |
| A2 / A7 | IoU 0,916, kleinster Wert in 60 s 0,908 (Handy gleich) | ja |
| A3 / A4 / A5 | 100 % offen, je 5 von 5. Zurück nach 0,9 s, Handy 0,9 bis 1,1 s | ja |
| A6 / A8 | 0,2 % (höchstens 0,3 %). Seitenflächen und Verdeckung angesehen | ja |
| B1 | mit Scrollen und Maus, je 2 Läufe: HD 530 59,7 / 59,8 fps in voller Auflösung (v13 musste senken). GTX 970 58,2 / 59,1 fps. Ein früherer Zwischenstand hatte dort 51,5 fps mit einem Hänger von 2,75 s direkt beim Start | ja |
| B2 / B3 / B4 | Claim-Mitte auf 0,0 px. 375 / 820 / 1440: 0 px Überlauf, 0 Fehler (320, nicht verlangt: 2 px, abgeschnitten). Kleinster Kontrast 11,0 : 1 | ja |
| B5 / B6 / B7 | beide ruhigen Fassungen angesehen. 26 von 26 Tests, Build grün. noindex live in Header und Meta | ja |
| S1 | Chroma Masse 0,9 / 3,1, Hintergrund 0,7 / 0,9 (Mittel / 99 %) | ja |
| S2 | L* 14 und 100 | ja |
| K1 | IoU 0,988 | ja |
| K2 | 239 von 239 Bildern mit 0 px Abstand zur letzten gemeldeten Mausposition | ja |
| K3 | Nachhängen, Tropfen, Flackern in Ruhe angesehen | ja |
| K4 | 9 von 9 Knöpfen und Links reagieren, Text darunter lesbar | ja |
| K5 | Textzeiger in beiden Feldern, Komet dort weg, Fokusrahmen wie in v13 | ja |
| K6 | beide Fälle `auto`, `comet.js` nicht geladen | ja |
| K7 | bloßes Berühren zeigt nichts, Ziehen zeigt ihn, 1,1 s nach dem Loslassen weg | ja |
| L1 | Datei hängt: Standbild nach 7,7 s. Datei fehlt: 1,4 s. Erste Anfrage hängt: Masse nach 6,4 s. Schrift und Icon hängen: 5,7 s | ja |

**Handy gedrosselt:** LCP 0,78 / 0,79 s im ersten Durchgang, 0,92 / 3,48 s im letzten. Der Ausreißer fiel unter Volllast an und ist nicht geklärt. CLS 0,
48 bis 56 fps.

**Ursache des einmaligen Nichtladens (v13): nicht bewiesen.** Ausgeschlossen als Hauptursache: kaltes Übersetzen der Shader (gemessen höchstens 1,1 s).
Indiz: Beim Vergleich mit der Vorschau brauchte ein Durchgang über 19 Dateien einmal über 100 s, danach waren 59 von 59 Anfragen schnell. In v13
wartete die Seite in so einem Fall ohne Grenze. In v14 greift dann der zweite Versuch oder das Standbild.

**Live nach der Auslieferung:** alle 20 Dateien per SHA gleich, 10 von 10 Aufrufen starten die Masse (2,0 bis 6,0 s), 0 Fehler, HD 530 59,9 fps, GTX 970 59,5 fps.

## Blindurteil (je Runde ein frischer Agent, Modell fable): Ziel bei Silber, Dichte und 3D verfehlt, Komet erkannt

| Runde | Silber | Dichte | 3D | Lesbarkeit | Spaß | Danach geändert |
|---|---|---|---|---|---|---|
| 1 | 6,5 | 6 | 7 | 7,5 | 7 | mehr Kontrast, warm/kühl, tieferer Körper, weniger Seegang |
| 2 | 6,5 | 5,5 | 7 | 8 | 7,5 | Hauptlicht nach vorn, vollere Striche, Schatten unter SPORTS weg |
| 3 | 6,5 | 6 | 7 | 7,5 | 8 | gegossenes Profil, Lichter verbunden, gerissene Masse glatter |
| 4 | **7** | **6,5** | **6,5** | **8** | **7,5** | nur noch: Treppen an SPORTS, blasserer Saum unten, SPORTS heller (nicht mehr bewertet) |

Zeiger, eigener Agent ohne Hinweis: „Komet“, 85 %.

Woran es liegt: Die Juroren nennen es weiter „Chrom“ und einen „aufgeblasenen Schlauch“. Die Striche des Zeichens sind schmal und überall gleich breit, und
mehr Masse kostet Logotreue. Beim Schneiden entstehen dünne, knittrige Zipfel. Die Wünsche widersprachen sich (Runde 2: weicheres Licht, Runde 3 und 4:
härtere Streifen). Mehrere störte die Lime-Spur neben dem Silber; sie ist von Fabi gewünscht und blieb. Bewertet wurden Einzelbilder, keine Bewegung.
