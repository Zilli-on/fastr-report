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
