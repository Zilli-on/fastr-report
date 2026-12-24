# OG SPORTS v15: das richtige Icon und saubere Schnitte

Baut auf v14 auf (`V14_SILBER_KOMET.md`): Raumlicht, Drehung, Seite und Texte sind gleich. Kriterien und Messwerte: `V15_ABNAHME.md`.

## Zeiger (`site/comet.js`)

- **Form:** `og-fastr-icon-lime.svg` (Portal-Rekonstruktion v1.0), Punkt für Punkt: runder voller Kopf, genau zwei Schweife. v14 hatte die alte Form aus
  `FASTR_Comet_Symbol.webp` (Ring mit Streifen). Die SVG ist mit `#E7FF1A` gefüllt, die Seite nimmt den Marken-Ton `#E3FF23`.
- **Leben:** Jeder Schweif ist eine Kette aus Mitte und Halbbreite (`TAILS`). `flame()` lässt die Mitte schwingen und die Dicke wandern, zur Spitze hin mehr. Der Kopf
  bleibt immer exakt rund, die Kopfmitte ist die Zeigerspitze. Beide Spitzen verlieren Tropfen.
- **Über Links:** Das Icon wird etwas größer und durchsichtig, sein Kopf bekommt einen Rand. Text darunter bleibt lesbar.

## Masse (`site/lava.js`): Feld statt Teilchen

Teilchen klumpen. Daher kamen in v14 Knitter, Wurst und Zipfel. v15 rechnet zwei glatte Felder auf der CPU (0,7 ms je Schritt):

1. **Haut** (`ux`, `uy`, Raster 12 Einheiten): gedämpfte Feder mit Nachbarn. Der Zeiger biegt sie, sie schwingt zurück.
2. **Öffnung** (`cuts`): Kapseln entlang des Wegs, jede mit eigenem Alter: auf, 0,8 s offen, dann zu.
3. **Oberflächenspannung** (`shape`): Zeichen minus Öffnung wird weichgezeichnet und bei der Hälfte geschnitten. Jedes Ende wird dadurch rund, dünne Reste verschwinden.
   O und G werden getrennt gerechnet, sonst schmelzen sie zusammen.
4. **Übergabe** (`near`): Nur nahe am Schnitt gilt der zusammengezogene Körper, sonst das offizielle SVG. `like` gleicht die Höhe an, sonst entsteht eine Naht.
5. **Längs ziehen** biegt den Strich im Ganzen zur Seite, untere Striche nur nach oben.
6. **Lange Wege:** Ältere Schnitte schließen schneller (`hurry`), damit nicht das halbe Zeichen offen steht.
7. **SPORTS** kommt direkt aus dem SVG und kennt weder Haut noch Öffnung.

Die Hauptlampe hat eine klare Unterkante, zwei Deckenlampen zeichnen die Schultern. Strahlen, die eine Kante nur streifen, werden genauer gesucht, sonst zerfällt der Umriss in Punkte.

## Handy

Logo 94 % breit, höher gesetzt, über ihm hellt eine Lampe die Wand auf. `.hero` hat dort keinen seitlichen Rand, sonst zoomt Chrome die Seite heraus.
