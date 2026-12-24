# OG SPORTS v13: das flüssige Logo

Fabi zu v12: mehr 3D, mehr Dichte, die Masse formt das OG-SPORTS-Logo, bleibt durchtrennbar und wabblig, „Own Greatness“
steht klein und zentral darunter und ist nicht flüssig. Kriterien und Messwerte: `V13_ABNAHME.md`.

## Seite

Die Masse ist auf der ganzen Seite dasselbe Logo. Jedes `.mark` ist ein Platz, zu dem sie beim Scrollen hinüberfließt.

| Abschnitt | Platz | Eigenes Verhalten |
|---|---|---|
| `#start` | groß, Mitte, Claim darunter | Ruheform, langsamer Seegang |
| `#verbindung` | rechts neben dem Text | O und G gehen auseinander und finden sich |
| `#fastr` | links neben dem Text | lehnt sich nach vorn, eine Welle läuft durch |
| `#sportler` | über dem Text | atmet, dreht sich weiter |
| `#du` | über der Frage | Ruheform |

Die Masse bleibt überall lavendel. Lime gibt es nur noch am FASTR-Knopf (das Zeichen gehört OG, nicht FASTR).

## Technik (`site/lava.js`, eigener Code, keine Bibliothek)

1. **Teilchen mit Sitzplatz (CPU).** Rund 2.400 Teilchen (Handy 1.330), jedes mit einem Platz im offiziellen SVG. Feder zum Platz,
   Zähigkeit, Druck. Der Zeiger schiebt sie weg, danach sind sie kurz taub, darum bleibt der Schnitt offen. Wer näher dran ist,
   tauscht den Platz: Ein Schnitt schließt sich von den Lippen her.
2. **Versatz-Feld (GPU).** Gemittelt wird nicht nur die Dichte, sondern auch der Versatz jedes Teilchens zu seinem Platz. Das Logo wird
   an der zurückgerechneten Stelle nachgeschlagen: Es biegt sich mit und bleibt scharf. Fehlt die Dichte, ist der Körper offen.
   Streuen die Versätze oder ist die Masse abgerissen, gilt nur noch die Dichte: Sie wird rund.
3. **Dicke.** Einmalig aus dem SVG gerechnet, wie ein Kissen unter Druck (Poisson-Gleichung). Keine Kante in der Strichmitte.
4. **Körper.** Vorder- und Rückseite, je Pixel ein Strahl mit 15 Schritten und 6 Halbierungen. Dazu Eigenschatten, Schatten auf der Wand,
   Kantenglättung und etwas Überstrahlung.
5. **Drehung.** Maus, eigenes Schwanken, auf Android die Neigung. iOS verlangt für die Neigung eine Erlaubnis per Dialog, darum schwankt es
   dort nur von selbst.
6. **Kneten statt zerfetzen.** Kurze Leine (Masse geht höchstens rund anderthalb Strichstärken weit), und je länger schnell gerührt wird, desto
   zäher wird sie.
7. **Rückfall.** Ohne WebGL 2 oder mit reduzierter Bewegung: `assets/v13/logo.webp`, `lava.js` wird nicht geladen. Neu erzeugen mit
   `scripts/v13/stills.py`, wenn sich das Material ändert.

Verworfen: freie Tropfen über dem Logo (machten aus dem O ein „Ö“ und hinterließen Nähte), feines Rauschen als Beulen (sah nach Stein aus).
