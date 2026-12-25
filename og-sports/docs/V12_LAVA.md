# OG SPORTS v12: die Lavalampe

Fabi, 23.12.2026: eine Masse zum Durchgleiten, die immer wieder zusammenfließt, frei ist und nur am Rand der Geschichte
zum Logo wird. Recherche: `V12_RESEARCH.md`. Kriterien und Messwerte: `V12_ABNAHME.md`.

## Seite

| Abschnitt | Text (alles aus v7/v11) | Verhalten der Masse |
|---|---|---|
| `#start` | Own Greatness. | Logo steht 1,5 s, bricht glühend auf, wird zur Lampe: eine schwere Hauptmasse, Satelliten lösen sich und kehren zurück |
| `#verbindung` | Die richtigen Menschen, … | drei Massen tauschen Materie aus |
| `#fastr` | Wir laufen schnell. Und zusammen. | Rudel, schnell, Lime (nur hier) |
| `#sportler` | Gesehen werden. | Ring öffnet sich um den Text |
| `#du` | Sportler, Marke oder einfach dabei? | findet sich zum Logo, steht rund 9 s, löst sich rund 6 s, findet sich wieder |

## Technik (`site/lava.js`, eigener Code)

Teilchenfluid auf der CPU, Feld und ein Schattierungspass auf der GPU. Dazu neu seit dem Prototyp:

- **Getrennte Körper kleben nicht:** Anziehung wirkt nur im selben Körper oder zwischen Paaren, die sich gerade treffen.
- **Worte sind Hindernisse** (`data-solid`): Körper suchen früh einen Weg darum herum. Zieht jemand die Masse darüber,
  deckelt der Shader dort die Helligkeit (gemessen mindestens 6,2 : 1).
- **Sitze im Logo werden getauscht**, sonst kommt keine Masse durch das Gedränge an ihren Platz.
- **Licht von unten, zwei Farbtöne** (Indigo bis Rosé, FASTR Grün bis Gelb), Adern statt weißer Flächen, unscharfe Körper
  im Hintergrund, Licht an der Hand.
- **Unsichtbare Hand:** Solange niemand etwas berührt hat, gleitet ab und zu eine Bewegung durch die Masse.
- **Tippen:** Stoßring plus Lichtwelle durch alle Körper.
- **Ohne WebGL 2 oder mit reduzierter Bewegung:** je Abschnitt ein Standbild (`assets/v12/`), `lava.js` wird nicht geladen.
  Neu erzeugen mit `scripts/v12/stills.py`, wenn sich Material oder Layout ändern.
