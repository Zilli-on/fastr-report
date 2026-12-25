# OG SPORTS v17: Das Logo schmilzt

Baut auf v16 auf (`V16_ANKER.md`). Kriterien und Messwerte: `V17_ABNAHME.md`. Seite, Texte, Ebenen, Studio, Licht und Silberschattierung sind unverändert.

## Entscheidung

Das Schnittfeld aus v16 kann nur Löcher öffnen und schließen. Fäden, Tropfen und Verschmelzen brauchen eine echte Flüssigkeit. Aus v12 bis v14 taugt die Idee der Teilchen mit
Sitzplatz im Logo; verworfen bleibt die verbogene Logo-Textur von damals (Gummi, Zipfel). Neu ist die Oberfläche: Sie kommt allein aus der Flüssigkeit, mit derselben Schattierung.

## Körper (`lava.js`, Abschnitt „matter“)

1. **Rund 3.400 Körner**, jedes sitzt in Ruhe auf einem Platz im offiziellen SVG. Ihre Zahl ändert sich nie: Nichts verschwindet, es fließt nur.
2. **Wärme** (`warm`): Die Hand schmilzt, was sie berührt, und ihre Umgebung. Über etwa 1 ist ein Korn ganz frei, darunter zieht es nach Hause, bei 0 sitzt es. Wärme wandert zum Nachbarn
   und nimmt um 0,46 je Sekunde ab. Daraus ergibt sich die Dauer.
3. **Flüssigkeit** (`flow`): Druck und Nahdruck nach Clavet u. a. 2005, Zähigkeit, dazu eine Oberflächenspannung über größere Strecken (`gather`, `PULL`): Fäden ziehen sich in die größere
   Masse, loses Metall wird rund.
4. **Lavalampe** (`climate`, `CELL`): Drei langsame Wellen, die sich nie wiederholen. Masse sammelt sich darin, die Hälse dazwischen werden dünn und reißen.
5. **Heimweg:** Körner tauschen unterwegs ihre Plätze. Wer am nächsten ist, schließt die Lücke, niemand muss durch das Gedränge.
6. **Haut** (`skin`, `surface`): Dichte ergibt den Umriss, die Dicke folgt derselben Kissen-Gleichung wie das Logo selbst. Wo die Dichte der Ruhe entspricht, zeigt der Shader das scharfe Logo,
   sonst die Flüssigkeit; der Übergang ist langsam (`molten`). Darum gibt es kein Einrasten, und in Ruhe ist das Bild dasselbe wie in v16.
7. **Grenzen** (`room`): Das Metall bleibt im Bild und lässt Kopfzeile, „Own Greatness.“ und Fußzeile frei.
8. **SPORTS schmilzt mit.** In Ruhe hat es die eigene, kleinere Höhe aus v16 (`TINY`); beim Schmelzen geht es weich in die gemeinsame über.
9. In Ruhe rechnet die Flüssigkeit nicht. Gerechnet und hochgeladen wird nur, wo etwas geschmolzen ist.

## Hand

- Ein Finger schmilzt, solange er liegt, eine Maus, bis sie 2,2 s stillsteht. Zwei Finger schmelzen beide; macht der Browser daraus einen Zoom, lassen sie los.
- Der Komet ist 27 % kleiner: Radius 10,9 statt 15 px am Finger, 9,1 statt 12,5 px an der Maus (`comet.js`).

## Verworfen

- Regelmäßige Wellen als Lavalampe: gleich große Perlen im Raster.
- Schwache Oberflächenspannung: Zweige und Netze statt Tropfen.
- Dicke ohne Kuppel: große Massen wurden oben flach und einfarbig.
- Atmen in Ruhe: nicht gebaut. Im Inneren der Striche bewegt sich das Licht schon seit v16, und der Umriss soll scharf stehen.

## Werkzeuge (`scripts/v17/`)

- `serve.py <ordner> <port>`: Ordner als Seite.
- `film.py <url?capture> <ordner> <w> <h> <dpr> [folge]`: Bildfolgen Schritt für Schritt, 12 Bilder je Sekunde, mit Fläche, IoU, Teilen, Randkontakt.
- `live.py <url> <ordner> <format ...>`: echte Berührungen auf der laufenden Seite, Bildfolgen vom Bildschirm, 30 s wildes Wischen, Reaktion, Scrollen.
- `scripts/v16/ebenen.py` und `vergleich_fps.py` gelten weiter. `finger.py` und `kruemel.py` prüfen aufgehobene v16-Regeln.
