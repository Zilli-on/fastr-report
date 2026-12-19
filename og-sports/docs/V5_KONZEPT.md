# OG SPORTS v5 — Konzept (17.12.2026)

Neukonzept, kein Weiterbau von v4 („Der Tempel"). Anlass: Fabi 17.12. ~03:20 — Design und Look and Feel
„extrem überholt"; OG SPORTS soll nicht in erster Linie für Projekte stehen, sondern als Welt entdeckt werden:
sehr clean, sehr wenig beim Ankommen, minimalistisch, professionell, roter Faden, klares Konzept.

## 1. Positionierung in einem Satz

**OG SPORTS verbindet im Sport, was zusammengehört — die richtigen Menschen, die richtigen Marken und die
richtigen Sportlerinnen und Sportler — und macht Sport in Österreich wertvoll, mit Blick über die Grenze.**

Kurzform für die Seite: *Wir verbinden Sport.*

## 2. Der rote Faden: eine Linie

Das ganze Konzept hängt an einem Bild: **die Verbindung**. Eine dünne Linie läuft durch die Seite. Sie
beginnt am Einstieg als einzelner Strich unter dem Satz, verbindet im Kern drei Punkte (Menschen · Marken ·
Sportler) und endet im Kontakt — der letzte Punkt bist du. Kein Ornament sonst: keine Rahmen, keine Tafeln,
keine Säulen, keine Effekte. Was nicht der Verbindung dient, fällt weg.

## 3. Welt zum Entdecken — Aufbau

Der Einstieg ist fast leer. Jede weitere Station sagt genau eine Sache. Wer weiterscrollt, entdeckt mehr; wer
oben bleibt, hat trotzdem den Kern.

| Station | Inhalt | Warum |
|---|---|---|
| 00 Einstieg | Logo, ein Satz „Wir verbinden Sport.", ein Strich, „Entdecken". Papiergrund, kein Bild. | Ruhe statt Kampagnen-Hero. Die Marke tritt zurück, die Haltung steht vorn. |
| 01 Haltung | Drei Zeilen, nacheinander: Die richtigen Menschen. Die richtigen Marken. Die richtigen Sportler. Darunter leise: Damit Sport in Österreich etwas wert ist. | Fabis Satz, auf das Nötigste gekürzt. |
| 02 Die Verbindung | Drei Punkte auf einer Linie: Menschen · Marken · Sportler. Antippen zeigt, was wir an diesem Punkt tun (ein Satz). | Das „Entdecken" als echte Interaktion, ohne Spielerei. Funktioniert auch ohne JS (alle drei Sätze sichtbar). |
| 03 Aus Wien | Ein großes eigenes Foto (Lauf in Wien, 25.10.2026, s/w), Satz: Aus Wien. Für Österreich. Und darüber hinaus. | Herkunft und internationaler Blick; echtes Bild, nicht Stock. |
| 04 Was schon lebt | Ein ruhiger Index (Zeilen): FASTR, FASTR30, FASTR Apparel, FASTR STICK, Live. Aufklappen zeigt Bild, zwei Zeilen, Status, Link. | Projekte sind Teil der Welt, nicht der Einstieg. Ehrliche Status bleiben. |
| 05 Du | „Sportler, Marke oder einfach dabei? Erzähl uns davon." Kontakt (lokaler Entwurf, nichts wird gesendet). | Die Linie endet bei der Person, die schreibt. |
| Fuß | © OG Sports GmbH · Impressum · Bildnachweise · DE/EN | Recht unverändert. |

## 4. Tonalität

- Kurz, ruhig, bestimmt. Hauptsätze. Kein Werbe-Superlativ, kein „revolutionär", kein Englisch-Mix im Deutschen
  außer Eigennamen.
- „Wir" statt Firmensprech. Sport wird nicht erklärt, sondern ernst genommen.
- Nichts erfinden: keine Partner, keine betreuten Athleten mit Namen, keine Zahlen, keine Termine.
- DE und EN gleichwertig (bestehende `data-de`/`data-en`-Mechanik).

## 5. Gestaltung

- **Eine Schriftfamilie: Archivo** (Fabi 05.11.). Stimmen über Gewicht und Breite: der große Satz leicht (300),
  enge Laufweite, gemischte Schreibung; Kleinzeilen 500, Versalien mit Sperrung; Fließtext 400.
- **Farben aus dem Brand-Kit:** Papier `#f0efea`, Nacht `#0a0a0a`, Lavendel `#6f6592` als einziger Akzent
  (die Linie, der aktive Punkt). Lime `#E3FF23` nur in der FASTR-Zeile. Logo nur schwarz/weiß aus dem Kit.
- **Raster:** 12 Spalten, aber fast alles sitzt in einer schmalen Textspalte links oder in der Mitte; viel
  Weißraum (eine Station ≈ eine Bildschirmhöhe auf dem Handy).
- **Bilder:** nur wo sie tragen — ein eigenes Foto in 03, je ein Bild beim Aufklappen in 04. Jedes Bild trägt
  sichtbar seine Kennzeichnung (Eigene Aufnahme / Symbolbild + Fotograf / KI-Visualisierung /
  Produktvisualisierung). Kein KI-Video. Das KI-Einstiegsmotiv von v4 fällt weg (Einstieg ohne Bild).

## 6. Interaktion

- Zurückhaltend und schnell: Einblenden beim Scrollen (Opacity + 12 px, 600 ms, einmalig), die Linie zeichnet
  sich einmal. `prefers-reduced-motion` schaltet alles ab. Ohne JS ist alles sichtbar.
- Index mit nativem `<details>`: Tastatur, Screenreader, ohne JS.
- Handy zuerst: Daumenzone für Menü/Kontakt, Ziele ≥ 44 px, keine Hover-Abhängigkeit.
- Erstladung klein: kein Bild über dem Falz, nur eine Schriftdatei vorgeladen.

## 7. Referenzen (beschrieben, nichts übernommen)

- Awwwards-Sammlung „Minimal" (awwwards.com/awwwards/collections/minimal/): Seiten, die mit einem Satz und viel
  Leere anfangen und Inhalt erst beim Scrollen freigeben.
- Podium by San Rita (Awwwards SOTD 27.06.2026, Sport-Portfolio): Sport ohne Sport-Klischee, ruhige Typografie,
  Bilder als Ausschnitte statt Vollflächen.
- Möbius Design Studio (Awwwards HM 31.10.2026, „Clean, Minimal"): Index-Listen statt Kachel-Raster.
- Wasserman / Octagon (Positionierung): Agenturen, die Athleten, Marken und Rechteinhaber verbinden — unser
  Satz ist die Wiener Fassung davon, ohne deren Größe zu behaupten.
- Aus dem v4-Benchmark weiter gültig: Tracksmith/SOM Studios für Haltung und Zurückhaltung.

## 8. Was bewusst wegfällt

Tempel und fünf Säulen, Bildstreifen 01–03, Manifest „Original grind." als eigenes Kapitel, Hoodie-Farbknöpfe,
STICK-3D-Viewer auf der Seite, Projekt-Dialoge, Bild-Inspektor, KI-Einstiegsmotiv. Die Dateien bleiben im
Repository (Hash-Tests), werden aber von der Seite nicht mehr verwendet, bis Fabi über sie entscheidet.
