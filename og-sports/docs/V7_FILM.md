# OG SPORTS v7: Der Film in der Box (19.12.2026)

Anlass: Fabi lehnte v6 ab (F241, 19.12.): Tiefe zu schwach, Schrift zu weit vorn, die Box „sieht noch nicht cool aus“.
Sein Bild: eine Sandkiste, die man seitlich aufklappt wie einen Kühlschrank, mit einem einzigen Fach und einer
eigenen Welt am Boden, die Schrift in der Tiefe darüber. Nachtrag 11:10: Scrollen gestaltet einen Film. Erst baut
sich die Szene auf, dann kommt die Schrift nach vorn, dann geht sie zurück, dann folgt die nächste Szene. Zum Start
das Logo groß und der Leitspruch.

## Ablauf (eine Zeitleiste je Abschnitt, gesteuert durch Scrollen)

| Abschnitt | Welt | Worte |
|---|---|---|
| 0 Start | Geschlossene Box (Lack, Dichtung, Griff) → Tür schwingt auf, Licht geht an | OG-SPORTS-Logo groß → **Original Grind. Own Greatness.** / Wir verbinden Sport. |
| 1 Laufen | Straße entsteht, Häuser und Tannen wachsen als Dorf, FASTR-Crew in Lime läuft | Wir laufen schnell. Und zusammen. |
| 2 Sportevent | Platz steigt auf, Linien, Tribünen füllen sich, Flutlicht, Spiel läuft | Wo Sport passiert. |
| 3 Sportler | Laufbahn, Podest, Sportlerin im Lichtkegel, Fotografen blitzen | Gesehen werden. |
| 4 Verbindung | Die drei Welten rücken klein zusammen, eine Linie verbindet sie, Läufer ziehen darauf | Wir verbinden Sport. → Logo + Kontakt-Knopf |

Die Worte ruhen in der Raummitte hinter der Türebene. Zum Lesen kommen sie flach zum Auge nach vorn, die Kamera
blickt dabei leicht hoch, damit sie vor der dunklen Rückwand stehen. Danach gehen sie zurück.

**Leitspruch:** „Original Grind. Own Greatness.“ ist die Signatur im Brand-Kit (`01_Identitaet/IDENTITAET.md`). Er
erklärt das „OG“ im Logo, das direkt davor groß steht. Lucien hatte „Original grind.“ selbst als Manifest gesetzt
(RC18). „Create your own luck“ stammt von Project50 und schied deshalb aus. Leise darunter steht der Satz der Seite
seit v5, „Wir verbinden Sport.“.

## Technik

- `site/film.js` (ES-Modul, three.js r170 selbst gehostet, MIT). Wird erst nach `load` per `import()` geladen; bis
  dahin ist das Poster (erstes Filmbild, WebP) die erste Malung.
- Alle Modelle sind prozedural aus Primitiven gebaut, keine fremden Assets. Sand- und Asphaltkörnung, Rasenstreifen
  und Wandraster sind selbst gebackene Canvas-Texturen. Umgebungslicht kommt aus RoomEnvironment (three.js).
- Tilt-Shift-Pass (eigener Shader) für den Miniatur-Look. Der Schärfebereich folgt der Schrift.
- Die Worte werden aus dem DOM-Text der Seite gezeichnet (`data-film="title|text"`), DE/EN wechseln mit. Im DOM
  bleiben sie für Screenreader erhalten. Der Canvas sagt nie etwas, das nicht auf der Seite steht.
- Ruhige Fassung: Bei `prefers-reduced-motion` oder ohne WebGL 2 startet kein Film. Jeder Abschnitt zeigt dann ein
  Standbild (3D-Szene, gekennzeichnet) neben echtem Text.
- Anpassung zur Laufzeit: Pixelverhältnis, dann MSAA, dann Schattenauflösung. Vor dem ersten Bild werden alle
  Shader vorkompiliert (verhindert Ruckler beim ersten Auftauchen einer Szene).
- Aufnahmen: `scripts/v7_capture.py` (Haken `?capture` → `window.__film.renderAt`), Messung: `scripts/v7_perf.py`.

## Messung (19.12., lokal, Chrome headless auf der echten GPU)

| Punkt | Wert |
|---|---|
| fps Desktop 1440×900, Intel HD 530 (ANGLE D3D11), 24-s-Scroll mit Mausbewegung | Mittel 56,1 · 5-%-Perzentil 30,0 · längstes Bild 50 ms |
| Handy-LCP 390×844, Slow 4G (400 kbit/s, 400 ms), CPU 4×, kalter Cache, 3 Läufe | 2268 / 2192 / 2216 ms (LCP = Leitspruch über dem Poster) |
| Ruhige Fassung (reduced motion / ohne WebGL) | kein Film, 5/5 Standbilder, 5/5 Titel sichtbar |
| `npm test` | 25/25 |

## Unabhängige Abnahme (Fable, nur Fabis Wortlaut + Storyboards)

Runden: 5 · 6 · 5,5 · 5 · **5/10**. Fable bestätigt die Struktur jede Runde, das Handwerk aber nicht. Offene
Punkte der letzten Runde, nach Wirkung sortiert:
1. Die Box soll auch innen sichtbar bleiben: Rand, Tür und Deckenlicht am Bildrand, Wandverlauf, Dunst.
2. Die Schrift soll physisch im Raum stehen: groß und beleuchtet an der Rückwand, teils von Szenenobjekten
   verdeckt, dann mit Schatten und Fokuswechsel durch die Szene nach vorn.
3. Die Szenen sollen den Boden füllen, wandfüllend, Kamera tiefer und näher, eigene Bildausschnitte je Gerät.
4. Modellqualität und Licht: gefaste, richtig modellierte Miniaturen, Umgebungsverdeckung, ein starkes Hauptlicht
   je Szene.
5. Verwandeln statt austauschen: Die Straße wird zur Seitenlinie, die Häuser sinken, während die Tribünen steigen,
   der Platz rollt sich zur Laufbahn.

Fehler-Lehren dieser Runde: `scroll-behavior: smooth` lässt `scrollTo` in Aufnahmen animieren (immer
`behavior: 'instant'`). Aufrechte Textebenen, von oben gesehen, verzerren trapezförmig und wirken wie
Kursivschrift. Eine Fase an der Hülle ragt in den Innenraum und verdeckt den Boden.
