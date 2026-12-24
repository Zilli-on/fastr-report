# OG SPORTS v14: flüssiges Silber und der Komet als Zeiger

Baut auf v13 auf (`V13_LOGO.md`): Teilchen, Versatz-Feld, Seite, Texte und Plätze sind gleich. Kriterien und Messwerte: `V14_ABNAHME.md`.

## Silber (`site/lava.js`, `SHADE_F`)

1. **Ein Raum statt Lichtflecken.** `studio()` rechnet echte Lichtflächen an Wänden, Decke und Boden: großes weiches Hauptlicht vorn oben, das in
   die Decke übergeht, Fenster links, schmale Leiste rechts, blasse Karte am Boden, dazwischen dunkel. Der Strahl trifft die Flächen an der
   richtigen Stelle, darum wandern die Spiegelungen, wenn sich der Körper dreht. Lampen eine Spur warm, Wände eine Spur kühl.
2. **Hauptlicht vorn.** Liegt das Licht nur oben, wird die Strichmitte schwarz und liest sich als Rinne. Vorn oben ist die Mitte am hellsten.
3. **Gegossenes Profil.** `hgt()` hat einen breiten Rücken und runde Schultern statt eines Rohrquerschnitts.
4. **Ruhige Normale.** Am Rand fein, auf dem Rücken weit gemittelt, in gerissener Masse noch weiter. Felder werden mit B-Splines gelesen und die
   Oberfläche in 32 Bit gerechnet: Ein Spiegel zeigt jede Rundungsstufe.
5. **Selbstspiegelung.** Trifft der gespiegelte Strahl die eigene Masse, sieht man deren dunkle Flanke.
6. **Längs ziehen.** `strokes()` kennt die Richtung jedes Strichs. Wer längs zieht, schiebt die Masse in einem Stück zur Seite, statt sie in zwei
   dünne Bänder zu teilen.

## Komet (`site/comet.js`, eigener Code, 2D-Canvas in der obersten Ebene)

- **Form:** Kontur aus `FASTR_Comet_Symbol.webp` nachgezogen (IoU 0,99), nicht aus der SVG-Rekonstruktion. Die Ringmitte ist die Zeigerspitze.
- **Schweife:** hängen an einem Seil hinter dem Ring, strecken sich mit dem Tempo und gehen in Ruhe in die Haltung des Zeichens zurück.
- **Tropfen:** lösen sich an den Spitzen, bleiben kurz durch einen Hals verbunden, werden kleiner, blitzen auf und sind weg.
- **Licht:** Der Komet spiegelt sich als kleine Lampe im Silber. Lime gibt es nur an ihm und am FASTR-Knopf.
- **Über Links und Knöpfen** öffnet sich der Ring, die Schweife werden blass, auf hellen Flächen wird er schwarz. Über Text blasser. In
  Eingabefeldern verschwindet er, dort gilt der Textzeiger.
- **Finger:** nur beim Ziehen, danach verglüht er. **Niemand bewegt etwas:** Der Komet fliegt ein- bis zweimal selbst durch das Logo.
- **Reduced Motion, kein WebGL 2:** Datei wird nicht geladen, normaler Mauszeiger.

## Laden

Nichts wartet mehr unbegrenzt: `load` höchstens 3 s, Logo-Bild 1 s, nach 2,5 s ein zweiter Versuch für `lava.js`, nach 6,5 s das Standbild.
Kommt die Masse später doch, löst sie das Standbild ab.

`overscroll-behavior-x: none`: Ein waagrechter Fingerstrich durchs Logo löste in Chrome „Zurück“ aus. Der Fehler steckte schon in v13.
